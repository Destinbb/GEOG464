/* ==========================================================================
   app.js: everything on the map page (map.html)
   To jump to a part, search (Cmd+F) for its number, e.g. "== 9." or "16c."

    1. Map and basemap (Esri tiles, credits)
    2. Loading message ("Loading bike data…")
    3. Locate me: the island box and finding the reader
    4. Comfort levels: separated / painted / shared from facility_type
    5. Locate me (continued): the button and the blue dot
    6. Route planner: find the addresses (Nominatim), ask OSRM for bike routes; focus mode
    7. Route scoring: measuring tools (degrees to metres, distance to a line, check points)
    8. Route scoring: heights and climbing (the 40 m grid)
    9. Route scoring: street names and the score of each route
   10. Showing the routes: buttons, Details, collision dots, Google Maps, BIXI, safety line
   11. The route form: boxes, phone panel, × buttons, My location
   12. Address suggestions (Photon) under the From and To boxes
   13. Swap and the Plan route button (what happens when you press it)
   13b. My routes: save a trip and plan it again (this browser only)
   14. Helpers: pavement colours, wrench icon, loading files and the height grid
   15. BIXI live feed
   16. Load all the data, then build every layer:
       16a. give the route scoring its data    16h. collisions: hexagons <-> dots switch
       16b. lane popups                         16i. steep sections
       16c. bike lane layers                    16j. the layer box list
       16d. pavement layer                      16k. BIXI layer
       16e. repair stations                     16l. layer box, year-round filter
       16f. collision dots                      16m. pavement legend
       16g. collision hexagons                  16n. status line
   17. If the data cannot load: the error message
   ========================================================================== */

// ========================================================================
// == 1. MAP AND BASEMAP: the Leaflet map, Esri tiles and the credits line
// ========================================================================
const map = L.map('map', { preferCanvas: true }).setView([45.515, -73.585], 13);
map.zoomControl.setPosition('bottomright');

// Basemap: Esri World Topographic. Light, natural colours (green parks, blue water, white and grey streets)
// that do not clash with the lane, pavement and report colours, and it shows terrain.
// Free with no account for non-commercial use; Esri asks for the credit below. Its full source list is long,
// so (like Esri's own Leaflet plugin) the map shows a short credit and the full list appears on hover over "others".
// The full credit is also in the Data sources tab.
const ESRI_SOURCES = 'Sources: Esri, HERE, Garmin, Intermap, increment P Corp., GEBCO, USGS, FAO, NPS, NRCAN, GeoBase, IGN, ' +
  'Kadaster NL, Ordnance Survey, Esri Japan, METI, Esri China (Hong Kong), (c) OpenStreetMap contributors, and the GIS User Community';
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 19,
  attribution: 'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Sources: Esri, HERE, Garmin, USGS and ' +
    '<abbr title="' + ESRI_SOURCES + '">others</abbr>'
}).addTo(map);
// The routes, addresses and repair stations come from OpenStreetMap data
map.attributionControl.addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors');
map.attributionControl.addAttribution(
  'Routing: <a href="https://routing.openstreetmap.de/about.html">FOSSGIS OSRM</a>, ' +
  'addresses: <a href="https://nominatim.org">Nominatim</a>'
);
// Phones: CSS shows the credits on one line ending in "…"; tapping them shows them in full
// (tapping one of their links still follows the link). The full credits are also in the Data sources tab.
const mapCredits = map.attributionControl.getContainer();
mapCredits.title = 'Tap to see all map credits';
mapCredits.addEventListener('click', function (event) {
  if (onPhone() && !event.target.closest('a')) mapCredits.classList.toggle('expanded');
});

const isPhone = window.innerWidth <= 800;

// ========================================================================
// == 2. LOADING MESSAGE shown until the data arrives
// ========================================================================
// ---------- Loading message ----------
// A box with a spinner in the middle of the map until the bike lanes arrive.
// The data-loading code further down removes it, whether the data loads or fails.
const loadingBox = L.DomUtil.create('div', 'map-loading', map.getContainer());
loadingBox.setAttribute('role', 'status');
loadingBox.innerHTML = '<span class="spinner" aria-hidden="true"></span>Loading bike data…';

// ========================================================================
// == 3. LOCATE ME: the island box and finding the reader's position
// ========================================================================
// ---------- Locate me ----------
// A rough box around the island of Montreal, used to keep address results on the island
const ISLAND = { west: -73.98, south: 45.40, east: -73.47, north: 45.71 };

// ========================================================================
// == 4. COMFORT LEVELS: separated / painted / shared, from how a lane is built
// ========================================================================
// ---------- Comfort levels: how a lane is built, not the city's "protected" flag ----------
// The city's PROTEGE_4S field really means "protected and kept open all winter", so lanes are grouped
// by facility_type instead. Every part of the map (layers, route scores) asks comfortLevel().
const COMFORT = {
  separated: { label: 'Separated from cars', color: '#2166ac', weight: 5, dashArray: null },
  painted: { label: 'Painted lane', color: '#6baed6', weight: 3, dashArray: null },
  shared: { label: 'Shared with traffic', color: '#d01c8b', weight: 2.5, dashArray: '8, 6' }
};
const SEPARATED_TYPES = [
  'Piste cyclable en site propre',          // dedicated bike path
  'Piste cyclable sur rue',                 // on-street protected lane
  'Piste cyclable au niveau du trottoir',   // sidewalk-level path
  'Sentier polyvalent'                      // multi-use trail
];
const PAINTED_TYPES = ['Bande cyclable'];   // bike lane: paint only

// 'separated', 'painted' or 'shared' (designated roadway, bicycle street, shared bus-bike lane, anything else)
function comfortLevel(facilityType) {
  if (SEPARATED_TYPES.includes(facilityType)) return 'separated';
  if (PAINTED_TYPES.includes(facilityType)) return 'painted';
  return 'shared';
}
// ========================================================================
// == 5. LOCATE ME (continued): the blue dot and the Locate me button
// ========================================================================
const myLocationLayer = L.layerGroup().addTo(map);
let myLocation = null;
let myLocationMarker = null;

function onIsland(latlng) {
  return latlng.lng > ISLAND.west && latlng.lng < ISLAND.east &&
    latlng.lat > ISLAND.south && latlng.lat < ISLAND.north;
}

// Ask the browser for the reader's position and draw it: a dot, plus a faint circle for its accuracy
function locateMe() {
  return new Promise(function (resolve, reject) {
    if (!navigator.geolocation) {
      reject(new Error('This browser cannot share your location.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(function (position) {
      myLocation = L.latLng(position.coords.latitude, position.coords.longitude);
      const accuracy = Math.round(position.coords.accuracy);
      myLocationLayer.clearLayers();
      L.circle(myLocation, {
        radius: accuracy, color: '#1f2d5a', weight: 1, fillOpacity: 0.1, interactive: false
      }).addTo(myLocationLayer);
      myLocationMarker = L.circleMarker(myLocation, {
        radius: 8, color: '#ffffff', weight: 3, fillColor: '#1f2d5a', fillOpacity: 1
      }).bindPopup(
        '<strong>You are here</strong><br>Accurate to about ' + accuracy + ' m.' +
        (onIsland(myLocation) ? '' : '<br>You seem to be off the island of Montreal; the bike network shown covers the island only.')
      ).addTo(myLocationLayer);
      resolve(myLocation);
    }, function (error) {
      reject(new Error(error.code === error.PERMISSION_DENIED
        ? 'Location is blocked. Allow location for this page in your browser settings, then try again.'
        : 'Your location could not be found. Try again, or type a starting address.'));
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });
}

// Locate me: a small crosshair button just above the + and − zoom buttons.
// A message (e.g. "Location is blocked") appears above the button when needed.
const LocateControl = L.Control.extend({
  onAdd: function () {
    const box = L.DomUtil.create('div', 'locate-map-control');
    box.innerHTML =
      '<p class="locate-message" role="status" hidden></p>' +
      '<div class="leaflet-bar">' +
        '<button id="locate-button" class="locate-icon" type="button" aria-label="Locate me" title="Locate me">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
            '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/>' +
            '<circle cx="12" cy="12" r="2.5" fill="currentColor"/>' +
            '<path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="currentColor" stroke-width="2"/>' +
          '</svg>' +
        '</button>' +
      '</div>';
    L.DomEvent.disableClickPropagation(box);
    return box;
  }
});
new LocateControl({ position: 'bottomright' }).addTo(map);

const locateButton = document.getElementById('locate-button');
const locateMessage = document.querySelector('.locate-message');

locateButton.addEventListener('click', function () {
  locateButton.disabled = true;
  locateButton.setAttribute('aria-label', 'Locating…');
  locateButton.title = 'Locating…';
  locateMessage.hidden = true;
  locateMe()
    .then(function (latlng) {
      map.setView(latlng, Math.max(map.getZoom(), 16));
      myLocationMarker.openPopup();
    })
    .catch(function (err) {
      locateMessage.textContent = err.message;
      locateMessage.hidden = false;
    })
    .finally(function () {
      locateButton.disabled = false;
      locateButton.setAttribute('aria-label', 'Locate me');
      locateButton.title = 'Locate me';
    });
});

// ========================================================================
// == 6. ROUTE PLANNER: find the addresses (Nominatim) and ask OSRM for bike routes
// ========================================================================
// ---------- Plan a route from A to B ----------
// Route line sits in its own pane, above the bike-lane layers, so toggling layers never hides it
map.createPane('routePane').style.zIndex = 450;
// The route is drawn on its own canvas that covers the whole map. Let clicks pass through it,
// so the bike-lane and pavement popups underneath still open while a route is shown.
map.getPane('routePane').style.pointerEvents = 'none';
const routeLayer = L.layerGroup().addTo(map);

// Focus mode: while a route is on the map, the lanes, pavement, steep sections and hexagons fade
// (the .route-focus rule in style.css) so the route stands out. Clear route brings them back.
function setRouteFocus(on) {
  map.getContainer().classList.toggle('route-focus', on);
}

// Makes one collision dot (with its popup). Filled in by section 16f once the collision data has loaded;
// the route uses it to show the collisions along the chosen route, even when the collision layer is off.
let makeCollisionMarker = null;

// My data for scoring routes; filled in once the GeoJSON files have loaded
// collisions and elevation stay null if their files fail
const routeData = { lanes: [], repairStations: [], collisions: null, collisionFeatures: null, elevation: null };

// Nominatim reads French street words best, so expand common English forms: "Blvd W" -> "boulevard Ouest"
function tidyAddress(text) {
  return text.trim()
    .replace(/\b(blvd|boul|boulevard)\b\.?/gi, 'boulevard')
    .replace(/\bave?\b\.?/gi, 'avenue')
    .replace(/\s+(w|west)\.?$/i, ' Ouest')
    .replace(/\s+(e|east)\.?$/i, ' Est');
}

// Turn an address or place name into a point on the island
// Downtown Montreal (Place Ville Marie), used to break ties between places with the same name
const DOWNTOWN = L.latLng(45.5017, -73.5673);

function findPlace(text) {
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&bounded=1' +
    '&viewbox=' + [ISLAND.west, ISLAND.north, ISLAND.east, ISLAND.south].join(',') +
    '&q=' + encodeURIComponent(tidyAddress(text));
  return fetch(url)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('The address search is not responding. Try again in a minute.');
      }
      return response.json();
    })
    .then(function (results) {
      if (results.length === 0) {
        throw new Error('Could not find "' + text + '" on the island of Montreal. Try a street address, e.g. 4500 rue Saint-Denis.');
      }
      // Some names match several places equally well, e.g. "McGill University" finds both the downtown
      // campus and the Macdonald campus in Sainte-Anne-de-Bellevue with the same score.
      // Among the matches that tie with the best one, take the one closest to downtown.
      const tied = results.filter(function (result) {
        return Math.abs(result.importance - results[0].importance) < 0.001;
      });
      const best = tied.reduce(function (closest, result) {
        const distance = DOWNTOWN.distanceTo([Number(result.lat), Number(result.lon)]);
        return distance < closest.distance ? { result: result, distance: distance } : closest;
      }, { result: results[0], distance: Infinity }).result;

      // Keep the first part of the long name (e.g. "Marché Atwater, Avenue Greene") so the reader can check the match
      const name = best.display_name.split(', ').slice(0, 3).join(', ');
      return { latlng: L.latLng(Number(best.lat), Number(best.lon)), name: name };
    });
}

// Ask the OpenStreetMap bike router for a route; it prefers bike paths and quiet streets
function findBikeRoute(start, end) {
  const url = 'https://routing.openstreetmap.de/routed-bike/route/v1/bike/' +
    start.lng + ',' + start.lat + ';' + end.lng + ',' + end.lat +
    '?overview=full&geometries=geojson&alternatives=true&steps=true';   // steps: street names along the route
  return fetch(url)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('The route planner is not responding. Try again in a minute.');
      }
      return response.json();
    })
    .then(function (result) {
      if (result.code !== 'Ok' || result.routes.length === 0) {
        throw new Error('No bike route was found between these two places.');
      }
      return result.routes;
    });
}

function routePin(label) {
  return L.divIcon({ className: 'route-pin', html: label, iconSize: [24, 24] });
}

// ========================================================================
// == 7. ROUTE SCORING, part 1: measuring tools (degrees to metres, distances, check points)
// ========================================================================
// ---------- Score each route with my own data ----------
// Longitude/latitude to metres on a flat grid around Montreal (accurate to well under 1% across the city)
const M_PER_DEG_LAT = 110540;
const M_PER_DEG_LON = 111320 * Math.cos(45.5 * Math.PI / 180);
function toMetres(lng, lat) {
  return [lng * M_PER_DEG_LON, lat * M_PER_DEG_LAT];
}

// Shortest distance from point p to the straight piece a-b, all in metres
function distanceToSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSquared = dx * dx + dy * dy;
  let t = lengthSquared === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));   // stay between a and b
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// Shortest distance from point p to a line made of many pieces
function distanceToLine(p, line) {
  let shortest = Infinity;
  for (let i = 1; i < line.length; i++) {
    shortest = Math.min(shortest, distanceToSegment(p, line[i - 1], line[i]));
  }
  return shortest;
}

// Prepare every bike lane once: its points in metres, a box around it, its comfort level, whether it is
// open year-round, and its pavement condition (looked up by ID_TRC; null when the survey has no record)
function buildLaneIndex(laneFeatures, pavementFeatures) {
  const pavementById = {};
  pavementFeatures.forEach(function (feature) {
    pavementById[feature.properties.ID_TRC] = feature.properties.pavement_condition;
  });
  const lanes = [];
  laneFeatures.forEach(function (feature) {
    const geometry = feature.geometry;
    const parts = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
    parts.forEach(function (coordinates) {
      const line = coordinates.map(function (c) { return toMetres(c[0], c[1]); });
      const xs = line.map(function (p) { return p[0]; });
      const ys = line.map(function (p) { return p[1]; });
      lanes.push({
        line: line,
        minX: Math.min(...xs), maxX: Math.max(...xs),
        minY: Math.min(...ys), maxY: Math.max(...ys),
        comfort: comfortLevel(feature.properties.facility_type),
        yearRound: feature.properties.year_round === 'Oui',
        pavement: pavementById[feature.properties.ID_TRC] || null
      });
    });
  });
  return lanes;
}

const CHECK_EVERY = 20;   // metres between check points along a route
const ON_LANE = 15;       // a check point this close to a bike lane counts as on it

// Points every 20 m along a line (in metres), starting at its first point
function checkPoints(line) {
  const points = [];
  let untilNext = 0;   // metres still to go before the next check point
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let along = untilNext;
    while (along <= length) {
      const t = length === 0 ? 0 : along / length;
      points.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      along += CHECK_EVERY;
    }
    untilNext = along - length;
  }
  return points;
}

// ========================================================================
// == 8. ROUTE SCORING, part 2: heights and climbing from the 40 m grid
// ========================================================================
// Height (m) at a point given in metres (from toMetres), blended from the 4 nearest cells of the 40 m grid.
// Returns null outside the grid or where it has no height.
function heightAt(p) {
  const g = routeData.elevation;
  const lon = p[0] / M_PER_DEG_LON;
  const lat = p[1] / M_PER_DEG_LAT;
  const col = (lon - g.info.west) / g.info.cell_lon - 0.5;
  const row = (g.info.north - lat) / g.info.cell_lat - 0.5;
  const c0 = Math.floor(col);
  const r0 = Math.floor(row);
  if (c0 < 0 || r0 < 0 || c0 + 1 >= g.info.cols || r0 + 1 >= g.info.rows) return null;
  const dc = col - c0;
  const dr = row - r0;
  const z = [g.heights[r0 * g.info.cols + c0], g.heights[r0 * g.info.cols + c0 + 1],
    g.heights[(r0 + 1) * g.info.cols + c0], g.heights[(r0 + 1) * g.info.cols + c0 + 1]];
  if (z.includes(g.info.nodata)) return null;
  return (z[0] * (1 - dc) * (1 - dr) + z[1] * dc * (1 - dr) + z[2] * (1 - dc) * dr + z[3] * dc * dr) / 10;   // decimetres to metres
}

// Climbing along a route, from heights at the check points (20 m apart), and the steepest 100 m.
// The grid wobbles by a few tenths of a metre, and adding up every tiny rise made a flat canal path
// look like 11 m of climbing. So a climb only counts once the route has risen at least 2 m above
// its lowest point since the last climb (bike apps use the same idea).
// Returns null when the height grid did not load or part of the route is outside it.
const CLIMB_THRESHOLD = 2;   // metres
function routeClimb(points) {
  if (!routeData.elevation || points.length < 2) return null;
  const heights = points.map(heightAt);
  if (heights.includes(null)) return null;
  let climb = 0;
  let low = heights[0];
  heights.forEach(function (h) {
    if (h < low) {
      low = h;
    } else if (h - low >= CLIMB_THRESHOLD) {
      climb += h - low;
      low = h;
    }
  });
  const span = 5;   // 5 check points of 20 m = 100 m
  let steepest = 0;
  let steepestAt = 0;   // the check point in the middle of the steepest 100 m (to name its street)
  if (heights.length > span) {
    for (let i = span; i < heights.length; i++) {
      const grade = Math.abs(heights[i] - heights[i - span]) / (span * CHECK_EVERY) * 100;
      if (grade > steepest) {
        steepest = grade;
        steepestAt = i - Math.floor(span / 2);
      }
    }
  } else {
    steepest = Math.abs(heights[heights.length - 1] - heights[0]) / ((heights.length - 1) * CHECK_EVERY) * 100;
  }
  return { climb: climb, steepest: steepest, steepestAt: steepestAt };
}

// ========================================================================
// == 9. ROUTE SCORING, part 3: street names, slope words and the score of one route
// ========================================================================
// The street a check point is on, from the router's turn-by-turn steps (each step has a street name
// and a length). Check point i is i × 20 m along my copy of the line; that is turned into a share of the
// router's own length, since the two measure the line slightly differently. Returns null for unnamed paths.
function streetNamer(route, line) {
  const steps = [];
  (route.legs || []).forEach(function (leg) { (leg.steps || []).forEach(function (step) { steps.push(step); }); });
  let lineLength = 0;
  for (let i = 1; i < line.length; i++) lineLength += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return function (index) {
    if (steps.length === 0 || lineLength === 0) return null;
    const along = index * CHECK_EVERY / lineLength * route.distance;
    let sum = 0;
    for (let i = 0; i < steps.length; i++) {
      sum += steps[i].distance;
      if (along <= sum) return steps[i].name || null;
    }
    return steps[steps.length - 1].name || null;
  };
}

// The street that comes up most often in a list of street names (unnamed paths left out), with its count
function mostCommonStreet(names) {
  const counts = {};
  names.forEach(function (name) { if (name) counts[name] = (counts[name] || 0) + 1; });
  let best = null;
  Object.keys(counts).forEach(function (name) { if (!best || counts[name] > counts[best]) best = name; });
  return best ? { name: best, count: counts[best] } : null;
}

// Slope in plain words, from a steepest-100-m grade: used in lane popups and route details.
// Over 6% is "steep", the same line as the Steep sections layer.
function slopeLevel(grade) {
  return grade < 3 ? 'gentle' : grade < 6 ? 'moderate' : grade < 10 ? 'steep' : 'very steep';
}

// What my data says about one route
function scoreRoute(route) {
  const line = route.geometry.coordinates.map(function (c) { return toMetres(c[0], c[1]); });
  const points = checkPoints(line);
  const streetAt = streetNamer(route, line);
  let onSeparated = 0;
  let onPainted = 0;
  let onYearRound = 0;
  let onPoorPavement = 0;
  let withCars = 0;               // no bike lane, or a lane shared with traffic
  const poorPavementStreets = [];  // the street of each check point on poor pavement
  points.forEach(function (p, index) {
    let nearest = null;
    let nearestDistance = ON_LANE;
    routeData.lanes.forEach(function (lane) {
      // Quick test first: skip lanes whose box is more than 15 m away
      if (p[0] < lane.minX - ON_LANE || p[0] > lane.maxX + ON_LANE ||
          p[1] < lane.minY - ON_LANE || p[1] > lane.maxY + ON_LANE) {
        return;
      }
      const distance = distanceToLine(p, lane.line);
      if (distance <= nearestDistance) {
        nearest = lane;
        nearestDistance = distance;
      }
    });
    if (nearest && nearest.comfort === 'separated') onSeparated += 1;
    if (nearest && nearest.comfort === 'painted') onPainted += 1;
    if (nearest && nearest.yearRound) onYearRound += 1;
    if (!nearest || nearest.comfort === 'shared') withCars += 1;
    if (nearest && (nearest.pavement === 'Mauvais' || nearest.pavement === 'Très mauvais')) {
      onPoorPavement += 1;
      poorPavementStreets.push(streetAt(index));
    }
  });

  const repairStations = routeData.repairStations.filter(function (feature) {
    const c = feature.geometry.coordinates;
    return distanceToLine(toMetres(c[0], c[1]), line) <= 200;
  }).length;

  // Bike collisions (2017–2021) within 25 m of the route. A quick box test first skips the many
  // collisions nowhere near the route; only the rest get the exact distance check.
  let collisions = null;   // stays null when the collision data did not load
  let collisionStreet = null;   // the street with the most of them
  const collisionIndex = [];    // which collisions (their place in the list) are along the route, to draw them
  if (routeData.collisions) {
    const xs = line.map(function (p) { return p[0]; });
    const ys = line.map(function (p) { return p[1]; });
    const box = { minX: Math.min(...xs) - 25, maxX: Math.max(...xs) + 25, minY: Math.min(...ys) - 25, maxY: Math.max(...ys) + 25 };
    routeData.collisions.forEach(function (p, i) {
      if (p[0] >= box.minX && p[0] <= box.maxX && p[1] >= box.minY && p[1] <= box.maxY &&
          distanceToLine(p, line) <= 25) {
        collisionIndex.push(i);
      }
    });
    const near = collisionIndex.map(function (i) { return routeData.collisions[i]; });
    collisions = near.length;
    // Each collision's street: the street of the nearest check point
    collisionStreet = mostCommonStreet(near.map(function (c) {
      let nearestIndex = 0;
      let nearestDistance = Infinity;
      points.forEach(function (p, index) {
        const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
        if (d < nearestDistance) { nearestDistance = d; nearestIndex = index; }
      });
      return streetAt(nearestIndex);
    }));
  }

  // Points readers added with memory.js: only problems and construction reports, within 50 m
  const readerPoints = (window.memory && window.memory.points) || [];
  const problems = readerPoints.filter(function (point) {
    return (point.cat === 'problem' || point.cat === 'observation') &&
      distanceToLine(toMetres(point.lng, point.lat), line) <= 50;
  });

  return {
    separatedShare: points.length ? onSeparated / points.length : 0,
    paintedShare: points.length ? onPainted / points.length : 0,
    yearRoundShare: points.length ? onYearRound / points.length : 0,
    withCarsShare: points.length ? withCars / points.length : 0,
    poorPavementKm: onPoorPavement * CHECK_EVERY / 1000,
    poorPavementStreet: mostCommonStreet(poorPavementStreets),   // { name, count } or null
    collisionStreet: collisionStreet,                             // { name, count } or null
    collisionIndex: collisionIndex,                               // the collisions to draw along the route
    repairStations: repairStations,
    collisions: collisions,
    climb: (function () {         // { climb, steepest, steepestAt, steepestStreet } or null
      const c = routeClimb(points);
      if (c) c.steepestStreet = streetAt(c.steepestAt);
      return c;
    })(),
    problems: problems
  };
}

// ========================================================================
// == 10. SHOWING THE ROUTES: buttons, Details, collision dots, Google Maps, BIXI, safety line
// ========================================================================
// A Google Maps link for one route, for turn-by-turn directions (cycling). Google picks its own way, so the link
// also passes 3 points along my route (a quarter, half and three quarters of the way) to keep Google close to it.
// 3 is the most Google accepts on every phone.
function googleMapsLink(route) {
  const c = route.geometry.coordinates;
  const place = function (k) { return c[k][1].toFixed(5) + ',' + c[k][0].toFixed(5); };   // "lat,lng"
  const along = [0];   // distance (m) from the start to each coordinate
  for (let k = 1; k < c.length; k++) {
    const a = toMetres(c[k - 1][0], c[k - 1][1]);
    const b = toMetres(c[k][0], c[k][1]);
    along.push(along[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = along[along.length - 1];
  const stops = [0.25, 0.5, 0.75].map(function (share) {
    let k = 0;
    while (k < c.length - 1 && along[k] < share * total) k++;
    return place(k);
  });
  return 'https://www.google.com/maps/dir/?api=1&travelmode=bicycling' +
    '&origin=' + place(0) + '&destination=' + place(c.length - 1) + '&waypoints=' + stops.join('%7C');
}

// Draw every route the router found, scored with my data, and let the reader pick one
function showRoutes(start, end, routes) {
  const scored = routeData.lanes.length > 0;   // false if the bike lanes have not loaded yet
  const scores = routes.map(function (route) { return scored ? scoreRoute(route) : null; });
  // "fastest" and "most separated" go on one route only when it is ahead in the numbers the reader sees
  // (whole minutes, whole %). On a tie (e.g. both 0% separated) neither label is shown, so it never misleads.
  function uniqueBest(values, higherIsBetter) {
    const best = higherIsBetter ? Math.max(...values) : Math.min(...values);
    return values.filter(function (v) { return v === best; }).length === 1 ? values.indexOf(best) : -1;
  }
  const minutes = routes.map(function (route) { return Math.max(1, Math.round(route.duration / 60)); });
  const fastest = routes.length > 1 ? uniqueBest(minutes, false) : -1;
  const mostSeparated = routes.length > 1 && scored
    ? uniqueBest(scores.map(function (s) { return Math.round(100 * s.separatedShare); }), true) : -1;
  // "flattest": the route with the least climbing (when every route has a climb and one is clearly lowest)
  const flattest = routes.length > 1 && scored && scores.every(function (s) { return s.climb; })
    ? uniqueBest(scores.map(function (s) { return Math.round(s.climb.climb); }), false) : -1;

  function draw(selected) {
    routeLayer.clearLayers();
    // The other routes: grey and dashed, underneath
    routes.forEach(function (route, i) {
      if (i === selected) return;
      L.geoJSON(route.geometry, {
        pane: 'routePane', interactive: false, style: { color: '#6b7280', weight: 4, opacity: 0.8, dashArray: '6, 6' }
      }).addTo(routeLayer);
    });
    // The chosen route: white casing under a dark line so it stands out from the blue and pink lanes
    L.geoJSON(routes[selected].geometry, {
      pane: 'routePane', interactive: false, style: { color: '#ffffff', weight: 9, opacity: 0.9 }
    }).addTo(routeLayer);
    L.geoJSON(routes[selected].geometry, {
      pane: 'routePane', interactive: false, style: { color: '#111827', weight: 5, opacity: 0.9 }
    }).addTo(routeLayer);
    L.marker(start.latlng, { icon: routePin('A'), title: 'Start: ' + start.name }).addTo(routeLayer);
    L.marker(end.latlng, { icon: routePin('B'), title: 'End: ' + end.name }).addTo(routeLayer);
    // The bike collisions along the chosen route, as dots, even when the collision layer is off:
    // where to take extra care. They are in routeLayer, so Clear route removes them too.
    if (scored && makeCollisionMarker && routeData.collisionFeatures) {
      scores[selected].collisionIndex.forEach(function (i) {
        makeCollisionMarker(routeData.collisionFeatures[i]).addTo(routeLayer);
      });
    }
    setRouteFocus(true);
    showResult(selected);
  }

  function showResult(selected) {
    routeResult.dataset.plan = planId;
    // The one-line summary on the phone panel's handle: the route on the map, its length, time and climb
    const shown = routes[selected];
    routeSheetHandle.querySelector('.sheet-summary').textContent =
      'Route ' + (selected + 1) + ': ' + (shown.distance / 1000).toFixed(1) + ' km, about ' +
      Math.max(1, Math.round(shown.duration / 60)) + ' min' +
      (scored && scores[selected].climb ? ', ↑ ' + Math.round(scores[selected].climb.climb) + ' m' : '');
    routeForm.classList.add('has-results');

    routeResult.textContent = '';
    const heading = document.createElement('p');
    heading.textContent = 'A: ' + start.name + '. B: ' + end.name + '.';
    routeResult.append(heading);

    // Which route is better on each Details line. Compared as shown (rounded), so routes that show the same
    // number tie and neither is marked. Only with two or more scored routes.
    function betterRoute(valueOf, higherIsBetter) {
      if (!scored || routes.length < 2) return -1;
      const values = routes.map(function (route, i) { return valueOf(scores[i], route); });
      if (values.includes(null)) return -1;
      const best = higherIsBetter ? Math.max(...values) : Math.min(...values);
      return values.filter(function (v) { return v === best; }).length === 1 ? values.indexOf(best) : -1;
    }
    const better = {
      climb: betterRoute(function (s) { return s.climb ? Math.round(s.climb.climb) : null; }, false),   // less climbing is better
      steepest: betterRoute(function (s) { return s.climb ? Math.round(s.climb.steepest) : null; }, false),
      separated: betterRoute(function (s) { return Math.round(100 * s.separatedShare); }, true),
      withCars: betterRoute(function (s) { return Math.round(100 * s.withCarsShare); }, false),
      yearRound: betterRoute(function (s) { return Math.round(100 * s.yearRoundShare); }, true),
      pavement: betterRoute(function (s) { return Number(s.poorPavementKm.toFixed(1)); }, false),
      repair: betterRoute(function (s) { return s.repairStations; }, true),
      collisions: betterRoute(function (s, route) {
        return s.collisions === null ? null : Number((s.collisions / (route.distance / 1000)).toFixed(1));
      }, false)
    };

    routes.forEach(function (route, i) {
      const labels = [];
      if (i === fastest) labels.push('fastest');
      if (i === mostSeparated) labels.push('most separated');
      if (i === flattest) labels.push('flattest');
      // The button: one short line with what a reader compares first (distance, time, climb, % separated)
      const summary = ['Route ' + (i + 1) + (labels.length ? ' (' + labels.join(', ') + ')' : ''),
        (route.distance / 1000).toFixed(1) + ' km',
        Math.max(1, Math.round(route.duration / 60)) + ' min'];
      if (scored && scores[i].climb) summary.push('↑ ' + Math.round(scores[i].climb.climb) + ' m');
      if (scored) summary.push(Math.round(100 * scores[i].separatedShare) + '% separated');

      // "Details": everything else, one fact per line
      const details = [];
      if (scored) {
        const s = scores[i];
        // Where it happens is added to the same line ("on Rue X"), so the list does not get longer
        if (s.climb) details.push({ text: 'Total climbing: ' + Math.round(s.climb.climb) + ' m', better: better.climb === i });
        if (s.climb) {
          const steepest = Math.round(s.climb.steepest);
          // Where: its street, or (on an unnamed path) how far along the route it is
          const along = s.climb.steepestAt * CHECK_EVERY;
          const where = s.climb.steepestStreet ? 'on ' + s.climb.steepestStreet
            : along < 300 ? 'near A' : route.distance - along < 300 ? 'near B' : 'about ' + (along / 1000).toFixed(1) + ' km from A';
          details.push({ text: 'Steepest 100 m: ' + steepest + '% (' + slopeLevel(steepest) + ')' +
            (steepest >= 3 ? ', ' + where : ''), better: better.steepest === i });
        }
        details.push({ text: Math.round(100 * s.separatedShare) + '% separated from cars', better: better.separated === i });
        details.push({ text: Math.round(100 * s.paintedShare) + '% on painted lanes', better: false });
        details.push({ text: Math.round(100 * s.withCarsShare) + '% riding with cars (no bike lane, or a shared lane)', better: better.withCars === i });
        details.push({ text: Math.round(100 * s.yearRoundShare) + '% on lanes open year-round', better: better.yearRound === i });
        details.push({ text: s.poorPavementKm.toFixed(1) + ' km on poor pavement' +
          (s.poorPavementKm >= 0.05 && s.poorPavementStreet ? ', most on ' + s.poorPavementStreet.name : ''), better: better.pavement === i });
        details.push({ text: s.repairStations + ' repair station' + (s.repairStations === 1 ? '' : 's') + ' within 200 m', better: better.repair === i });
        // Collisions as a count and per km, so a longer route is not unfairly penalised
        if (s.collisions !== null) {
          details.push({ text: s.collisions + ' bike collision' + (s.collisions === 1 ? '' : 's') + ' within 25 m (2017–2021), ' +
            (s.collisions / (route.distance / 1000)).toFixed(1) + ' per km' +
            (s.collisionStreet && s.collisionStreet.count >= 2 ? ', most on ' + s.collisionStreet.name + ' (' + s.collisionStreet.count + ')' : ''),
            better: better.collisions === i });
        }
      }

      const option = document.createElement('div');
      option.className = 'route-option';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'route-choice';
      button.setAttribute('aria-pressed', String(i === selected));
      button.textContent = summary.join(' · ');
      button.addEventListener('click', function () {
        draw(i);
        if (onPhone()) setSheetCollapsed(true);   // fold the panel so the newly chosen route shows
      });
      option.append(button);

      // <details> opens and closes by itself, with the keyboard too, and screen readers know it
      if (details.length) {
        const more = document.createElement('details');
        more.className = 'route-details';
        const toggle = document.createElement('summary');
        toggle.textContent = 'Details';
        const list = document.createElement('ul');
        details.forEach(function (fact) {
          const li = document.createElement('li');
          li.textContent = fact.text + (fact.better ? ' (better)' : '');
          if (fact.better) li.className = 'better';
          list.append(li);
        });
        more.append(toggle, list);
        option.append(more);
      }
      routeResult.append(option);
    });

    // Right under the route buttons, so they show without scrolling (on phones too):
    // Navigate in Google Maps: my map does not give turn-by-turn directions, so this opens the chosen route
    // in Google Maps (cycling), in a new tab. Only sent to Google if the reader presses it.
    const google = document.createElement('a');
    google.className = 'route-google';
    google.href = googleMapsLink(routes[selected]);
    google.target = '_blank';
    google.rel = 'noopener';
    google.textContent = 'Navigate Route ' + (selected + 1) + ' in Google Maps ↗';
    google.setAttribute('aria-label', 'Navigate Route ' + (selected + 1) + ' in Google Maps (opens in a new tab)');
    routeResult.append(google);

    // ☆ Save route: keeps this trip (its two places) in My routes, in this browser only (§13b)
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'route-save';
    function showSaved(saved) {
      save.textContent = saved ? '★ Saved' : '☆ Save route';
      save.disabled = saved;
    }
    showSaved(isRouteSaved(start, end));
    // Pressing it swaps the button for a small name box ("Home to school"), filled with a name to start from.
    // Enter or Save keeps the route under that name; Esc or Cancel puts the button back.
    save.addEventListener('click', function () {
      const box = document.createElement('span');
      box.className = 'route-save-name';
      const name = document.createElement('input');
      name.type = 'text';
      name.maxLength = 40;
      name.value = defaultTripName();
      name.placeholder = 'e.g. Home to school';
      name.setAttribute('aria-label', 'Name for this route, e.g. Home to school');
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.textContent = 'Save';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.textContent = 'Cancel';
      function finish(keep) {
        box.replaceWith(save);
        if (!keep) { save.focus(); return; }
        if (saveRoute(start, end, name.value.trim())) {
          showSaved(true);
        } else {
          save.textContent = 'Could not save (this browser blocks storage)';
        }
      }
      ok.addEventListener('click', function () { finish(true); });
      cancel.addEventListener('click', function () { finish(false); });
      name.addEventListener('keydown', function (event) {
        // Enter here saves the name; it must not also press Plan route (the box is inside the route form)
        if (event.key === 'Enter') { event.preventDefault(); finish(true); }
        if (event.key === 'Escape') { event.preventDefault(); finish(false); }
      });
      box.append(name, ok, cancel);
      save.replaceWith(box);
      name.focus();
      name.select();
    });
    routeResult.append(save);

    // Clear route: starts over. Removes the lines, pins, dots and results, and empties From and To
    // (to change just one address, each box has its own × button)
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'route-clear';
    clear.textContent = 'Clear route';
    clear.addEventListener('click', function () {
      routeLayer.clearLayers();
      setRouteFocus(false);
      routeResult.textContent = '';
      [routeFrom, routeTo].forEach(function (input) {
        input.value = '';
        delete chosenPlaces[input.id];
        input.dispatchEvent(new Event('input'));   // hides the box's × button
      });
      resetRouteSheet();
      routeFrom.focus();
    });
    routeResult.append(clear);

    // What the teal dots along the route are (the collision layer may be off, so say it here)
    if (scored && makeCollisionMarker && scores[selected].collisionIndex.length) {
      const count = scores[selected].collisionIndex.length;
      const dots = document.createElement('p');
      dots.className = 'route-collision-note';
      // A teal dot like the ones on the map, then the text (the dot is only a picture, so screen readers skip it)
      const dot = document.createElement('span');
      dot.className = 'route-collision-dot';
      dot.setAttribute('aria-hidden', 'true');
      dots.append(dot, count + ' bike collision' + (count === 1 ? '' : 's') +
        ' along Route ' + (selected + 1) + ' (2017–2021). Take extra care at these locations; tap a dot for details.');
      routeResult.append(dots);
    }

    const note = document.createElement('p');
    if (!scored) {
      note.textContent = 'The bike-lane data has not loaded yet, so these routes are not scored. Try again in a moment.';
    } else {
      const problems = scores[selected].problems;
      // Notes are typed by readers: show them as text (textContent), never as HTML
      note.textContent = problems.length === 0
        ? 'No problems reported by cyclists within 50 m of this route.'
        : 'Reported by cyclists within 50 m of this route: ' +
          problems.map(function (p) { return p.note || '(no note)'; }).join('; ') + '.';
    }
    routeResult.append(note);

    const caveat = document.createElement('p');
    caveat.textContent = (routes.length === 1 ? 'The router found only one route for this trip. ' : '') +
      'The router suggests the routes; the map scores them. Pavement is only known where a bike lane matched the city survey.';
    routeResult.append(caveat);

    // Nearest BIXI (filled in below once the live feed answers)
    const bixiNote = document.createElement('p');
    bixiNote.className = 'bixi-note';
    bixiNote.textContent = bixiText;
    bixiNote.hidden = !bixiText;
    routeResult.append(bixiNote);

    // Safety reminder: one small line, so readers who skip the landing page still see it
    const safety = document.createElement('p');
    safety.className = 'safety-note';
    safety.textContent = 'Routes are suggestions, not a guarantee of safety. Watch the road, follow signals, and check conditions as you ride.';
    routeResult.append(safety);

  }

  // Nearest BIXI with a bike to the start, and with a free dock to the end (live feed)
  let bixiText = '';
  function nearestBixi(latlng, test) {
    const here = toMetres(latlng.lng, latlng.lat);
    let best = null;
    bixiCache.stations.forEach(function (station) {
      if (!test(station)) return;
      const there = toMetres(station.lon, station.lat);
      const distance = Math.hypot(there[0] - here[0], there[1] - here[1]);
      if (!best || distance < best.distance) best = { station: station, distance: distance };
    });
    return best;
  }
  loadBixi().then(function () {
    const bike = nearestBixi(start.latlng, function (s) { return s.renting && s.bikes > 0; });
    const dock = nearestBixi(end.latlng, function (s) { return s.returning && s.docks > 0; });
    // "Nearest BIXI station to start: Marché Atwater, 89 m away (22 bikes, 5 free docks)."
    // The start's station is the nearest one with a bike; the end's is the nearest one with a free dock.
    function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
    function stationText(found, where) {
      return 'Nearest BIXI station to ' + where + ': ' + found.station.name + ', ' +
        formatLength(Math.round(found.distance)) + ' away (' + plural(found.station.bikes, 'bike') + ', ' +
        plural(found.station.docks, 'free dock') + ').';
    }
    bixiText =
      (bike ? stationText(bike, 'start') : 'No BIXI station with bikes near the start.') + ' ' +
      (dock ? stationText(dock, 'end') : 'No BIXI station with free docks near the end.');
  }).catch(function (err) {
    console.error(err);
    bixiText = 'BIXI is not available right now.';
  }).then(function () {
    // Show it if these routes are still the ones on screen
    const note = routeResult.querySelector('.bixi-note');
    if (note && routeResult.dataset.plan === planId) {
      note.textContent = bixiText;
      note.hidden = false;
    }
  });
  const planId = String(Date.now());

  draw(mostSeparated >= 0 ? mostSeparated : fastest >= 0 ? fastest : 0);
  // Phones: fold the panel and close the keyboard, so the route shows on the map,
  // then zoom so the routes are not hidden behind the folded panel
  if (onPhone()) {
    setSheetCollapsed(true);
    if (document.activeElement) document.activeElement.blur();
  }
  map.fitBounds(L.geoJSON(routes.map(function (r) { return r.geometry; })).getBounds().pad(0.1), {
    paddingBottomRight: [0, onPhone() ? routeForm.offsetHeight + 16 : 0]
  });
}

// ========================================================================
// == 11. THE ROUTE FORM: boxes, phone panel, × buttons, My location
// ========================================================================
const routeForm = document.getElementById('route-form');
const routeFrom = document.getElementById('route-from');
const routeTo = document.getElementById('route-to');
const routeResult = document.getElementById('route-result');
const MY_LOCATION = 'My location';

// ---------- Phones: the route form is a panel over the bottom of the map ("bottom sheet") ----------
// Once a route is planned, the panel folds down to one line (the handle) so the route shows on the map;
// tapping the handle opens it again. CSS only does this on phones; on a computer nothing changes.
const routeSheetHandle = document.getElementById('route-sheet-handle');
function onPhone() {
  return window.matchMedia('(max-width: 800px)').matches;
}
function setSheetCollapsed(collapsed) {
  routeForm.classList.toggle('collapsed', collapsed);
  routeSheetHandle.setAttribute('aria-expanded', String(!collapsed));
  routeSheetHandle.querySelector('.sheet-action').textContent = collapsed ? 'Show details ▲' : 'Hide ▼';
}
// No route any more (Clear route, or a box emptied): back to the plain form
function resetRouteSheet() {
  routeForm.classList.remove('has-results');
  setSheetCollapsed(false);
}
routeSheetHandle.addEventListener('click', function () {
  setSheetCollapsed(!routeForm.classList.contains('collapsed'));
});

// × buttons in the From and To boxes: show one only when its box has text.
// Pressing it empties the box and removes the planned route, since the route no longer matches.
document.querySelectorAll('.clear-button').forEach(function (button) {
  const input = document.getElementById(button.dataset.clears);
  function showButton() {
    button.hidden = input.value === '';
  }
  input.addEventListener('input', showButton);
  button.addEventListener('click', function () {
    input.value = '';
    showButton();
    routeLayer.clearLayers();
    setRouteFocus(false);
    routeResult.textContent = '';
    resetRouteSheet();
    input.focus();
  });
});

// On phones the route form is folded up; the "Plan a route" button opens and closes it.
// (On a computer the button is hidden by CSS and the form is always open.)
const routeToggle = document.getElementById('route-toggle');
routeToggle.addEventListener('click', function () {
  const opening = routeToggle.getAttribute('aria-expanded') !== 'true';
  routeToggle.setAttribute('aria-expanded', String(opening));
  routeForm.closest('.tools').classList.toggle('route-open', opening);
  if (opening) {
    routeFrom.focus();
  }
  map.invalidateSize();
});

// Use the reader's location as the start (chosen from the From suggestions)
function useMyLocation() {
  routeFrom.value = MY_LOCATION;
  // Setting the value from code fires no input event, so send one to show (or hide) the × button
  routeFrom.dispatchEvent(new Event('input'));
  routeResult.textContent = 'Finding your location…';
  locateMe()
    .then(function () {
      routeResult.textContent = 'Start set to your location. Now type where you want to go.';
      routeTo.focus();
    })
    .catch(function (err) {
      routeFrom.value = '';
      routeFrom.dispatchEvent(new Event('input'));
      routeResult.textContent = err.message;
    });
}

// ========================================================================
// == 12. ADDRESS SUGGESTIONS (Photon) under the From and To boxes
// ========================================================================
// ---------- Address suggestions under the From and To boxes ----------
// Suggestions come from Photon, an OpenStreetMap search made for search-as-you-type
// (Nominatim's rules do not allow it). Each suggestion already has its point, so a chosen
// suggestion does not need to be looked up again when the reader presses Plan route.
const chosenPlaces = {};   // the suggestion picked in each box: { text, place }

// The place picked for a box, but only if the box still shows exactly that text
function chosenPlace(input) {
  const chosen = chosenPlaces[input.id];
  return chosen && chosen.text === input.value.trim() ? chosen.place : null;
}

// A readable line from Photon's fields, e.g. "Marché Atwater, Avenue Atwater, Le Sud-Ouest, Montréal"
function photonLabel(p) {
  const street = p.street ? (p.housenumber ? p.housenumber + ' ' + p.street : p.street) : null;
  const parts = [p.name, street, p.district || p.locality, p.city];
  return parts.filter(function (part, i) { return part && parts.indexOf(part) === i; }).join(', ');
}

function searchPhoton(text) {
  // lang=fr: Photon otherwise answers in the browser's language, and the island check below needs the French name
  const url = 'https://photon.komoot.io/api/?limit=5&lang=fr' +
    '&bbox=' + [ISLAND.west, ISLAND.south, ISLAND.east, ISLAND.north].join(',') +
    '&q=' + encodeURIComponent(text);
  return fetch(url)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('Photon answered ' + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      const seen = {};
      return data.features.filter(function (feature) {
        // The search box also reaches Laval and Longueuil: keep places on the island, like the bike network
        return feature.properties.county === 'Agglomération de Montréal';
      }).map(function (feature) {
        const c = feature.geometry.coordinates;
        return { label: photonLabel(feature.properties), latlng: L.latLng(c[1], c[0]) };
      }).filter(function (item) {
        if (!item.label || seen[item.label]) return false;   // skip blank and repeated lines
        seen[item.label] = true;
        return true;
      });
    });
}

// Turn a box into a combobox: a list of suggestions that works with the mouse, touch and keyboard
function addSuggestions(input, offerMyLocation) {
  const list = document.getElementById(input.getAttribute('aria-controls'));
  const extras = offerMyLocation ? [{ label: MY_LOCATION, myLocation: true }] : [];
  let items = [];
  let active = -1;        // which suggestion the arrow keys are on; -1 means none
  let timer = null;
  let requestNumber = 0;  // so a slow, older answer never replaces a newer one

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }

  function show(newItems) {
    items = newItems;
    list.textContent = '';
    items.forEach(function (item, i) {
      const li = document.createElement('li');
      li.id = list.id + '-' + i;
      li.className = 'suggestion' + (item.myLocation ? ' suggestion-location' : '') + (item.note ? ' suggestion-note' : '');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      if (item.note) li.setAttribute('aria-disabled', 'true');
      li.textContent = item.label;   // shown as text, never as HTML
      // mousedown, not click: it runs before the box loses focus, so the list is still there
      li.addEventListener('mousedown', function (event) {
        event.preventDefault();
        if (!item.note) choose(item);
      });
      list.append(li);
    });
    active = -1;
    input.removeAttribute('aria-activedescendant');
    list.hidden = items.length === 0;
    input.setAttribute('aria-expanded', String(items.length > 0));
  }

  function highlight(index) {
    list.querySelectorAll('.suggestion').forEach(function (li, i) {
      li.classList.toggle('active', i === index);
      li.setAttribute('aria-selected', String(i === index));
    });
    active = index;
    if (index >= 0) {
      input.setAttribute('aria-activedescendant', list.id + '-' + index);
      document.getElementById(list.id + '-' + index).scrollIntoView({ block: 'nearest' });
    }
  }

  // Move the highlight up or down, skipping notes that cannot be chosen
  function move(step) {
    let next = active;
    for (let tries = 0; tries < items.length; tries++) {
      next = (next + step + items.length) % items.length;
      if (!items[next].note) {
        highlight(next);
        return;
      }
    }
  }

  function choose(item) {
    close();
    if (item.myLocation) {
      useMyLocation();
      return;
    }
    input.value = item.label;
    chosenPlaces[input.id] = { text: item.label, place: { latlng: item.latlng, name: item.label } };
    input.dispatchEvent(new Event('input'));   // shows the × button (this event is ignored below)
    if (input === routeFrom) routeTo.focus();
  }

  function update() {
    const text = input.value.trim();
    clearTimeout(timer);
    if (text.length < 3) {
      show(extras);   // too short to search: only "My location" (From box), or nothing
      return;
    }
    // Wait until the reader pauses typing for 0.3 s, so Photon gets one request per pause
    timer = setTimeout(function () {
      const mine = ++requestNumber;
      searchPhoton(text)
        .then(function (results) {
          if (mine !== requestNumber || document.activeElement !== input) return;
          show(extras.concat(results));
        })
        .catch(function () {
          if (mine !== requestNumber || document.activeElement !== input) return;
          show(extras.concat([{
            label: 'Suggestions are not available right now. You can still type the full address and press Plan route.',
            note: true
          }]));
        });
    }, 300);
  }

  input.addEventListener('input', function (event) {
    if (!event.isTrusted) return;   // the page changed the text itself (e.g. after a choice): do not search again
    update();
  });
  input.addEventListener('focus', update);
  input.addEventListener('blur', close);

  // Plan route (also Enter in a box): close the list and cancel any search still on its way,
  // so suggestions do not stay open (or pop up a moment later) over the route results
  routeForm.addEventListener('submit', function () {
    clearTimeout(timer);
    requestNumber++;
    close();
  });

  input.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (list.hidden) {
        update();
      } else {
        move(event.key === 'ArrowDown' ? 1 : -1);
      }
    } else if (event.key === 'Enter' && !list.hidden && active >= 0) {
      event.preventDefault();   // choose the suggestion instead of planning the route
      choose(items[active]);
    } else if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      close();
    }
  });
}

addSuggestions(routeFrom, true);
addSuggestions(routeTo, false);

// ========================================================================
// == 13. SWAP AND PLAN ROUTE: what happens when the reader presses Plan route
// ========================================================================
// ⇅ Swap: From and To change places, together with the suggestions picked in them,
// so nothing has to be looked up again. The reader then presses Plan route as usual.
document.getElementById('route-swap').addEventListener('click', function () {
  const fromText = routeFrom.value;
  routeFrom.value = routeTo.value;
  routeTo.value = fromText;
  const fromChosen = chosenPlaces[routeFrom.id];
  chosenPlaces[routeFrom.id] = chosenPlaces[routeTo.id];
  chosenPlaces[routeTo.id] = fromChosen;
  // Setting the text from code fires no input event, so send one to show or hide each × button
  routeFrom.dispatchEvent(new Event('input'));
  routeTo.dispatchEvent(new Event('input'));
});

routeForm.addEventListener('submit', function (event) {
  event.preventDefault();
  const fromText = routeFrom.value.trim();
  const toText = routeTo.value.trim();
  if (fromText === '' || toText === '') {
    routeResult.textContent = 'Type a start and an end address, or choose "My location" in the From box for the start.';
    return;
  }

  const submitButton = routeForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  routeResult.textContent = 'Planning your route…';

  // Each end is "My location" (it can be in either box after a Swap), a picked suggestion
  // (which already has its point), or text that still has to be looked up with Nominatim
  function isMyLocation(text) {
    return text.toLowerCase() === MY_LOCATION.toLowerCase();
  }
  function needsLookup(input, text) {
    return !isMyLocation(text) && !chosenPlace(input);
  }
  function placeFor(input, text) {
    if (isMyLocation(text)) {
      return (myLocation ? Promise.resolve(myLocation) : locateMe()).then(function (latlng) {
        return { latlng: latlng, name: 'your location' };
      });
    }
    return chosenPlace(input) ? Promise.resolve(chosenPlace(input)) : findPlace(text);
  }

  // Nominatim asks for no more than one request per second: wait only if both ends are looked up there
  const wait = needsLookup(routeFrom, fromText) && needsLookup(routeTo, toText) ? 1000 : 0;
  placeFor(routeFrom, fromText)
    .then(function (start) {
      return new Promise(function (resolve) { setTimeout(resolve, wait); })
        .then(function () { return placeFor(routeTo, toText); })
        .then(function (end) { return [start, end]; });
    })
    .then(function ([start, end]) {
      return findBikeRoute(start.latlng, end.latlng).then(function (routes) {
        return [start, end, routes];
      });
    })
    .then(function ([start, end, routes]) {
      showRoutes(start, end, routes);
    })
    .catch(function (err) {
      routeResult.textContent = err.message;
    })
    .finally(function () {
      submitButton.disabled = false;
    });
});

// ========================================================================
// == 13b. MY ROUTES: save a trip, and plan it again with one tap (saved in this browser only)
// ========================================================================
// A saved trip is its two places (box text, point and name) and the reader's name for it ("Home to school"). Tapping it fills
// From and To and plans the route again, so the scores, collisions and BIXI are always up to date.
// Saved with remember.js's helpers (localStorage, one list per site folder). Nobody else sees it.
const MY_ROUTES_KEY = geog464StorageKey('routes');
const MY_ROUTES_MAX = 10;
const myRoutesBox = document.getElementById('my-routes');

function loadMyRoutes() {
  return geog464Load(MY_ROUTES_KEY, []);
}

// One end of a trip as it is saved. "My location" is saved as the point it was at the time,
// so the trip can be planned again later without asking for the reader's position.
function savedEnd(input, place) {
  const text = input.value.trim();
  return {
    text: text.toLowerCase() === MY_LOCATION.toLowerCase() ? 'My location (saved)' : text,
    lat: Math.round(place.latlng.lat * 1e5) / 1e5,
    lng: Math.round(place.latlng.lng * 1e5) / 1e5,
    name: place.name
  };
}

// The same trip: both ends within about 20 m of a saved one
function sameTrip(trip, start, end) {
  function near(a, b) { return Math.abs(a.lat - b.lat) < 0.0002 && Math.abs(a.lng - b.lng) < 0.0002; }
  return near(trip.from, start.latlng) && near(trip.to, end.latlng);
}

function isRouteSaved(start, end) {
  return loadMyRoutes().some(function (trip) { return sameTrip(trip, start, end); });
}

// The name a trip starts with in the name box: "Atwater Market → 4500 rue Saint-Denis"
// ("Parc Jarry, 205 Rue…" is shortened to "Parc Jarry")
function defaultTripName() {
  function short(input) {
    const text = input.value.trim();
    return text.toLowerCase() === MY_LOCATION.toLowerCase() ? 'My location' : text.split(',')[0].slice(0, 30);
  }
  return short(routeFrom) + ' → ' + short(routeTo);
}

// Adds the trip at the top of the list, under the reader's name for it (at most 10; the oldest goes).
// Returns false if storage is blocked.
function saveRoute(start, end, name) {
  const from = savedEnd(routeFrom, start);
  const to = savedEnd(routeTo, end);
  const trip = { label: name || defaultTripName(), from: from, to: to };
  const trips = loadMyRoutes().filter(function (t) { return !sameTrip(t, start, end); });
  trips.unshift(trip);
  const ok = geog464Save(MY_ROUTES_KEY, trips.slice(0, MY_ROUTES_MAX));
  drawMyRoutes();
  return ok;
}

// Fill From and To with a saved trip and plan it (the places already have their points: no lookup needed)
function planSavedTrip(trip) {
  [[routeFrom, trip.from], [routeTo, trip.to]].forEach(function (pair) {
    const input = pair[0];
    const end = pair[1];
    input.value = end.text;
    chosenPlaces[input.id] = { text: end.text, place: { latlng: L.latLng(end.lat, end.lng), name: end.name } };
    input.dispatchEvent(new Event('input'));   // shows the × button (and does not search: see §12)
  });
  myRoutesBox.open = false;
  routeForm.requestSubmit();
}

// The My routes list: each trip's name (tap to plan it) and Remove route to delete it. Hidden while it is empty.
function drawMyRoutes() {
  const trips = loadMyRoutes();
  const list = myRoutesBox.querySelector('.my-routes-list');
  list.textContent = '';
  myRoutesBox.querySelector('.my-routes-count').textContent = trips.length;
  myRoutesBox.hidden = trips.length === 0;
  trips.forEach(function (trip, i) {
    const li = document.createElement('li');
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'my-route-go';
    go.textContent = trip.label;   // text, never HTML
    go.title = 'Plan this route: ' + trip.from.text + ' to ' + trip.to.text;
    go.addEventListener('click', function () { planSavedTrip(trip); });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'my-route-delete';
    remove.textContent = 'Remove route';
    remove.setAttribute('aria-label', 'Remove saved route ' + trip.label);
    remove.addEventListener('click', function () {
      const rest = loadMyRoutes();
      rest.splice(i, 1);
      geog464Save(MY_ROUTES_KEY, rest);
      drawMyRoutes();
      // If this trip's results are on screen, its Save button can be used again
      const saveButton = routeResult.querySelector('.route-save');
      if (saveButton && saveButton.disabled) { saveButton.disabled = false; saveButton.textContent = '☆ Save route'; }
    });
    li.append(go, remove);
    list.append(li);
  });
}
drawMyRoutes();

// ========================================================================
// == 14. HELPERS: pavement colours, wrench icon, loading files and the height grid
// ========================================================================
const pavementColours = {
  'Excellent': '#ffffd4',
  'Bon': '#fed98e',
  'Moyen': '#fe9929',
  'Mauvais': '#d95f0e',
  'Très mauvais': '#993404'
};
const pavementConditionNames = {
  'Excellent': 'Excellent',
  'Bon': 'Good',
  'Moyen': 'Fair',
  'Mauvais': 'Poor',
  'Très mauvais': 'Very poor'
};

function colourForPavement(condition) {
  return pavementColours[condition] || '#888888';
}

// Lengths in plain words: "326 m" under 1 km, "2.4 km" from 1 km up
function formatLength(metres) {
  if (!metres) return 'not recorded';
  return metres < 1000 ? Math.round(metres) + ' m' : (metres / 1000).toFixed(1) + ' km';
}

// A white wrench (the "tool" icon from Feather Icons, MIT licence), for repair stations and their legend
const WRENCH_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" ' +
  'stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91' +
  'a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
function loadGeoJSON(path) {
  return fetch(path).then(function (response) {
    if (!response.ok) {
      throw new Error('Could not load ' + path + ': HTTP ' + response.status);
    }
    return response.json();
  });
}

// The 40 m height grid made in the notebook: a small description (JSON) and the heights themselves
// (whole decimetres, 2 bytes each, rows from north to south), read as numbers with an Int16Array.
function loadElevationGrid() {
  function get(path, read) {
    return fetch(path).then(function (response) {
      if (!response.ok) {
        throw new Error('Could not load ' + path + ': HTTP ' + response.status);
      }
      return read(response);
    });
  }
  return Promise.all([
    get('../data/elevation_grid.json', function (response) { return response.json(); }),
    get('../data/elevation_grid.bin', function (response) { return response.arrayBuffer(); })
  ]).then(function ([info, buffer]) {
    const heights = new Int16Array(buffer);
    if (heights.length !== info.rows * info.cols) {
      throw new Error('The elevation grid is not the size its description says');
    }
    return { info: info, heights: heights };
  });
}

// ========================================================================
// == 15. BIXI LIVE FEED: stations, bikes and free docks (used by the layer and the routes)
// ========================================================================
// ---------- BIXI stations (live) ----------
// BIXI's public feed (GBFS): where each station is, and how many bikes and free docks it has right now.
// Fetched only when needed (the BIXI layer turned on, or a route planned) and reused for a minute.
const BIXI_FEED = 'https://gbfs.velobixi.com/gbfs/2-2/en/';
let bixiCache = null;
function loadBixi() {
  if (bixiCache && Date.now() - bixiCache.loadedAt < 60000) return Promise.resolve(bixiCache);
  function get(name) {
    return fetch(BIXI_FEED + name + '.json').then(function (response) {
      if (!response.ok) throw new Error('BIXI ' + name + ': HTTP ' + response.status);
      return response.json();
    });
  }
  return Promise.all([get('station_information'), get('station_status')]).then(function ([info, status]) {
    const statusById = {};
    status.data.stations.forEach(function (s) { statusById[s.station_id] = s; });
    const stations = info.data.stations.map(function (s) {
      const now = statusById[s.station_id] || {};
      return {
        name: s.name, lat: s.lat, lon: s.lon,
        bikes: now.num_bikes_available || 0,
        ebikes: now.num_ebikes_available || 0,
        docks: now.num_docks_available || 0,
        renting: now.is_renting === 1,
        returning: now.is_returning === 1,
        reported: now.last_reported   // seconds since 1970
      };
    }).filter(function (s) { return s.renting || s.returning; });   // skip stations closed for the season
    bixiCache = { stations: stations, loadedAt: Date.now() };
    return bixiCache;
  });
}

// A white bicycle on BIXI red, for the stations and their layer box swatch
const BIKE_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" ' +
  'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
  '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/>' +
  '<path d="M5.5 16 9.5 8h5l4 8M9.5 8 12.5 16 14.5 8M8 6h3"/></svg>';

// "3 min ago" from a time in seconds since 1970
function minutesAgo(seconds) {
  if (!seconds) return 'time not recorded';
  const minutes = Math.max(0, Math.round((Date.now() / 1000 - seconds) / 60));
  return minutes < 1 ? 'just now' : minutes + ' min ago';
}

// ========================================================================
// == 16. LOAD ALL THE DATA, THEN BUILD EVERY LAYER (everything below runs once the files arrive)
// ========================================================================
Promise.all([
  loadGeoJSON('../data/bike_lanes_clean_english.geojson'),
  loadGeoJSON('../data/bike_lanes_with_pavement.geojson'),
  // Repair stations are optional: if they fail, return null so the bike lanes still load
  loadGeoJSON('../data/repair_stations.geojson').catch(function (err) {
    console.error(err);
    return null;
  }),
  // Bike collisions are optional too
  loadGeoJSON('../data/bike_collisions.geojson').catch(function (err) {
    console.error(err);
    return null;
  }),
  // The height grid is optional too: without it, routes are still scored, just without the climb
  loadElevationGrid().catch(function (err) {
    console.error(err);
    return null;
  }),
  // The collision hexagons are optional too: without them, collisions show as dots at every zoom
  loadGeoJSON('../data/collision_hexes.geojson').catch(function (err) {
    console.error(err);
    return null;
  })
])
  .then(function ([data, pavementData, repairData, collisionData, elevationGrid, hexData]) {
    loadingBox.remove();   // the data is here: take the loading message off the map

    // ----- 16a. Give the route scoring its data -----
    // Give the route planner my bike lanes, pavement and repair stations for scoring
    routeData.lanes = buildLaneIndex(data.features, pavementData.features);
    routeData.repairStations = repairData ? repairData.features : [];
    // Each collision's point in metres, worked out once so every route can be checked quickly
    routeData.elevation = elevationGrid;
    routeData.collisionFeatures = collisionData ? collisionData.features : null;
    routeData.collisions = collisionData ? collisionData.features.map(function (feature) {
      const c = feature.geometry.coordinates;
      return toMetres(c[0], c[1]);
    }) : null;

    // ----- 16b. Lane popups: what you see when you click a lane -----
    const facilityTypeNames = {
      'Bande cyclable': 'Bike lane',
      'Chaussée désignée': 'Designated roadway',
      'Piste cyclable au niveau du trottoir': 'Sidewalk-level bike path',
      'Piste cyclable en site propre': 'Dedicated bike path',
      'Piste cyclable sur rue': 'On-street bike lane',
      'Sentier polyvalent': 'Multi-use trail',
      'Vélorue': 'Bicycle street',
      'Voie partagée Bus-Vélo': 'Shared bus-bike lane'
    };

    function slopeText(p) {
      if (p.slope_max === null || p.slope_max === undefined) return 'too short to measure';
      return slopeLevel(p.slope_max) + ' (steepest 100 m: ' + p.slope_max + '%, end to end: ' + p.slope_avg + '%)';
    }

    function addLanePopup(feature, layer) {
      const p = feature.properties;
      const yesNoNames = {
        'Oui': 'Yes',
        'Non': 'No'
      };
      layer.bindPopup(
        '<strong>' + (facilityTypeNames[p.facility_type] || p.facility_type || 'Bike lane') + '</strong><br>' +
        'Area: ' + (p.area || 'not recorded') + '<br>' +
        'Comfort: ' + COMFORT[comfortLevel(p.facility_type)].label +
        (p.facility_type === 'Sentier polyvalent' ? ' (shared with people walking)' : '') + '<br>' +
        'Year-round: ' + (yesNoNames[p.year_round] || p.year_round || 'unknown') + '<br>' +
        'Length: ' + formatLength(p.length_m) + '<br>' +
        'Slope: ' + slopeText(p)
      );

      // Thicken the line on hover, then put it back to its normal width
      const normalWeight = layer.options.weight;
      layer.on('mouseover', function () {
        layer.setStyle({ weight: normalWeight + 8 });
      });
      layer.on('mouseout', function () {
        layer.setStyle({ weight: normalWeight });
      });
    }

    // ----- 16c. Bike lane layers (separated, painted, shared) and the year-round filter -----
    // One layer per comfort level. Its filter also hides seasonal lanes while "Year-round routes only" is ticked.
    let yearRoundOnly = false;
    function showsLane(feature, level) {
      return comfortLevel(feature.properties.facility_type) === level &&
        (!yearRoundOnly || feature.properties.year_round === 'Oui');
    }
    function makeLaneLayer(level) {
      const c = COMFORT[level];
      return L.geoJSON(data, {
        filter: function (feature) { return showsLane(feature, level); },
        style: { color: c.color, weight: c.weight, opacity: 0.9, dashArray: c.dashArray },
        onEachFeature: addLanePopup
      });
    }
    // Only separated lanes show at the start, to keep the first view calm; painted and shared are one click away
    const laneLayers = {
      separated: makeLaneLayer('separated').addTo(map),
      painted: makeLaneLayer('painted'),
      shared: makeLaneLayer('shared')
    };
    // ----- 16d. Pavement condition layer -----
    const pavementLayer = L.geoJSON(pavementData, {
      style: function (feature) {
        return {
          color: colourForPavement(feature.properties.pavement_condition),
          weight: 5,
          opacity: 0.9
        };
      },
      onEachFeature: function (feature, layer) {
        const p = feature.properties;
        layer.bindPopup(
          '<strong>Street pavement condition: ' + (pavementConditionNames[p.pavement_condition] || p.pavement_condition || 'not recorded') + '</strong><br>' +
          'Pavement score: ' + (p.pavement_pci != null ? Math.round(p.pavement_pci) + ' out of 100 (higher is better)' : 'not recorded') + '<br>' +
          'Surveyed: ' + (p.survey_date || 'not recorded')
        );
      }
    });

    // ----- 16e. Repair stations layer (and saving them to My repair stations) -----
    // OpenStreetMap tags use 'yes'/'no'; missing tags mean nobody recorded it
    function yesNo(value) {
      return value === 'yes' ? 'Yes' : value === 'no' ? 'No' : 'not recorded';
    }

    // Most stations have no name in OpenStreetMap, so number them for the popup and the saved list
    let stationNumber = 0;
    const repairLayer = L.geoJSON(repairData, {
      // Each station is a white wrench on a green circle (an HTML icon), so it reads as "repair" without the legend
      pointToLayer: function (feature, latlng) {
        return L.marker(latlng, {
          icon: L.divIcon({ className: 'repair-icon', html: WRENCH_SVG, iconSize: [24, 24] }),
          title: 'Bike repair station'
        });
      },
      onEachFeature: function (feature, layer) {
        const p = feature.properties;
        stationNumber += 1;
        p.label = 'Repair station ' + stationNumber + (p.operator ? ' (' + p.operator + ')' : '');
        layer.bindPopup(
          '<strong>' + p.label + '</strong><br>' +
          'Air pump: ' + yesNo(p['service:bicycle:pump']) + '<br>' +
          'Tools: ' + yesNo(p['service:bicycle:tools']) + '<br>' +
          'Hours: ' + (p.opening_hours || 'not recorded') + '<br>' +
          'Operator: ' + (p.operator || 'not recorded')
        );
      }
    });

    // Readers can save repair stations; the list stays in their own browser (remember.js)
    if (repairData) {
      rememberMarks(map, repairLayer, { idField: '@id', nameField: 'label', title: 'My repair stations' });
    }

    // ----- 16f. Collision dots (street level) -----
    // Bike collisions, 2017–2021 (City of Montréal / SAAQ). Teal dots (a colour no other layer uses), bigger and darker
    // the more serious the collision. Off at the start; the reader turns it on in the layer box.
    const COLLISION_STYLE = {
      'Fatal': { radius: 7, fillColor: '#064e50' },
      'Serious injury': { radius: 6, fillColor: '#0f7b7d' },
      'Minor injury': { radius: 4, fillColor: '#36a9ab' },
      'Property damage only': { radius: 3, fillColor: '#8fd0d1' }
    };
    function cyclistsHurt(p) {
      const parts = [];
      if (p.cyclists_killed) parts.push(p.cyclists_killed + (p.cyclists_killed === 1 ? ' cyclist' : ' cyclists') + ' killed');
      if (p.cyclists_injured) parts.push(p.cyclists_injured + (p.cyclists_injured === 1 ? ' cyclist' : ' cyclists') + ' injured');
      return parts.length ? parts.join(', ') : 'no cyclist hurt';
    }
    // Collision dots are small map markers (like the repair stations), so they sit above the planned route and each
    // one can be clicked; a marker only catches clicks on itself, so the lanes and hexagons around it still work.
    // Only the dots in view (plus a margin) are drawn, refreshed as the reader pans, to stay light on a phone.
    const collisionLayer = L.layerGroup();
    function collisionPopup(p) {
      return '<strong>Collision involving a bike</strong><br>' +
        'Date: ' + p.date + '<br>' +
        'Severity: ' + p.severity + '<br>' +
        'Cyclists: ' + cyclistsHurt(p) + '<br>' +
        'Street: ' + (p.street || 'street not recorded');
    }
    function drawCollisionDots() {
      collisionLayer.clearLayers();
      if (!collisionData) return;
      const view = map.getBounds().pad(0.25);
      collisionData.features.forEach(function (feature) {
        const c = feature.geometry.coordinates;
        if (!view.contains([c[1], c[0]])) return;
        makeCollisionMarker(feature).addTo(collisionLayer);
      });
    }
    // One collision dot with its popup (also used for the dots along a planned route, see section 10)
    makeCollisionMarker = function (feature) {
      const c = feature.geometry.coordinates;
      const s = COLLISION_STYLE[feature.properties.severity] || COLLISION_STYLE['Property damage only'];
      const size = s.radius * 2 + 6;   // + the 2 px white border on each side (style.css), so the grey keeps its size
      const marker = L.marker([c[1], c[0]], {
        icon: L.divIcon({ className: 'collision-icon', html: '<span style="background:' + s.fillColor + '"></span>', iconSize: [size, size] }),
        title: 'Bike collision: ' + feature.properties.severity
      });
      marker.feature = feature;
      return marker.bindPopup(collisionPopup(feature.properties));
    };

    // ----- 16g. Collision hexagons (city level) and clicking them -----
    // Collision hexagons (made in the notebook): at city zoom, 250 m hexagons shaded by how many bike collisions
    // each holds, in the same teal as the dots. They sit in their own pane below the lanes so the lanes stay on top.
    const HEX_LEVELS = [   // [at least, colour, legend label], darkest first
      [11, '#0b5e60', '11 or more'],
      [7, '#1f8a8c', '7–10'],
      [4, '#4fb3b5', '4–6'],
      [2, '#8fd0d1', '2–3'],
      [1, '#c7ebeb', '1']
    ];
    function hexColour(count) {
      return HEX_LEVELS.find(function (level) { return count >= level[0]; })[1];
    }
    map.createPane('hexPane').style.zIndex = 380;
    // The lanes' canvas sits on top and catches every click, so the hexagons cannot receive clicks themselves
    // (interactive: false). Instead, a click on the map that misses the lanes opens the popup of the hexagon under it.
    const hexLayer = L.geoJSON(hexData, {
      pane: 'hexPane',
      interactive: false,
      style: function (feature) {
        return { color: '#ffffff', weight: 1, fillColor: hexColour(feature.properties.collisions), fillOpacity: 0.6 };
      }
    });

    // Is a point inside a polygon ring? Count how many edges a line going right from the point crosses: odd means inside.
    function insideRing(lng, lat, ring) {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[j];
        if ((y1 > lat) !== (y2 > lat) && lng < (x2 - x1) * (lat - y1) / (y2 - y1) + x1) inside = !inside;
      }
      return inside;
    }
    map.on('click', function (event) {
      if (!map.hasLayer(collisionGroup) || !collisionGroup.hasLayer(hexLayer)) return;   // only while hexagons show
      const hit = hexData.features.find(function (feature) {
        return insideRing(event.latlng.lng, event.latlng.lat, feature.geometry.coordinates[0]);
      });
      if (!hit) return;
      const p = hit.properties;
      L.popup()
        .setLatLng(event.latlng)
        .setContent('<strong>' + p.collisions + ' bike collision' + (p.collisions === 1 ? '' : 's') +
          '</strong> in this 250 m area (2017–2021)<br>' + p.serious + ' serious or fatal<br>Zoom in to see each one.')
        .openOn(map);
    });

    // ----- 16h. Collisions: switch between hexagons and dots as you zoom, and the hexagon legend -----
    // One "Bike collisions" entry in the layer box: hexagons when zoomed out, the individual dots from street level
    const DOTS_FROM_ZOOM = 15;
    const collisionGroup = L.layerGroup();
    // Bottom-left, stacked above Report or suggest: the right side already has the layer box, Locate me and zoom
    const hexLegend = L.control({ position: 'bottomleft' });
    hexLegend.onAdd = function () {
      const div = L.DomUtil.create('div', 'legend');
      div.innerHTML = '<strong>Bike collisions per 250 m (2017–2021)</strong>' +
        HEX_LEVELS.slice().reverse().map(function (level) {
          return '<span class="legend-item"><i style="background:' + level[1] + '"></i>' + level[2] + '</span>';
        }).join('');
      return div;
    };
    function showCollisionsForZoom() {
      const dots = !hexData || map.getZoom() >= DOTS_FROM_ZOOM;
      const wanted = dots ? collisionLayer : hexLayer;
      if (dots) drawCollisionDots();   // the dots in view
      if (!collisionGroup.hasLayer(wanted)) {
        collisionGroup.clearLayers();
        collisionGroup.addLayer(wanted);
      }
      // The legend explains the hexagons, so it shows only while they do
      if (!dots && map.hasLayer(collisionGroup)) {
        hexLegend.addTo(map);
      } else {
        hexLegend.remove();
      }
    }
    // zoomend switches hexagons and dots; moveend (panning) redraws the dots that are now in view
    map.on('zoomend moveend', function () {
      if (map.hasLayer(collisionGroup)) showCollisionsForZoom();
    });

    // ----- 16i. Steep sections layer (red band) -----
    // Steep sections: lanes whose steepest 100 m is 6% or more, as a wide see-through red band, like a highlighter.
    // It sits in its own pane just below the lanes (Leaflet's lanes are at 400) so each lane's own colour shows on top,
    // and it ignores clicks so clicking still opens the lane's popup with its slope.
    map.createPane('steepPane').style.zIndex = 390;
    const steepLayer = L.geoJSON(data, {
      pane: 'steepPane',
      interactive: false,
      filter: function (feature) { return feature.properties.slope_max >= 6; },
      style: { color: '#d7301f', weight: 12, opacity: 0.45, lineCap: 'round' }
    });

    // ----- 16j. The list of layers in the layer box -----
    const overlays = {
      '<span class="layer-swatch separated"></span>Separated from cars': laneLayers.separated,
      '<span class="layer-swatch painted"></span>Painted lanes': laneLayers.painted,
      '<span class="layer-swatch shared"></span>Shared with traffic': laneLayers.shared,
      '<span class="layer-swatch steep"></span>Steep sections (over 6%)': steepLayer,
      '<span class="layer-swatch pavement"></span>Pavement condition (matched streets)': pavementLayer
    };
    if (repairData) {
      overlays['<span class="layer-swatch repair">' + WRENCH_SVG + '</span>Bike repair stations'] = repairLayer;
    }
    if (collisionData) {
      overlays['<span class="layer-swatch collision"></span>Bike collisions (2017–2021)'] = collisionGroup;
    }

    // ----- 16k. BIXI layer -----
    // BIXI stations: drawn when the layer is turned on, from the live feed
    const bixiLayer = L.layerGroup();
    overlays['<span class="layer-swatch bixi">' + BIKE_SVG + '</span>BIXI stations (live)'] = bixiLayer;
    function drawBixi() {
      loadBixi().then(function (cache) {
        bixiLayer.clearLayers();
        cache.stations.forEach(function (s) {
          const marker = L.marker([s.lat, s.lon], {
            icon: L.divIcon({ className: 'bixi-icon', html: BIKE_SVG, iconSize: [22, 22] }),
            title: 'BIXI station: ' + s.name
          });
          const popup = document.createElement('div');   // built with textContent: station names come from BIXI's feed
          const name = document.createElement('strong');
          name.textContent = s.name;
          const counts = document.createElement('div');
          counts.textContent = s.bikes + ' bike' + (s.bikes === 1 ? '' : 's') +
            (s.ebikes ? ' (' + s.ebikes + ' electric)' : '') + ' · ' + s.docks + ' free dock' + (s.docks === 1 ? '' : 's');
          const when = document.createElement('div');
          when.textContent = (s.renting ? '' : 'Not renting right now. ') + 'Updated ' + minutesAgo(s.reported);
          popup.append(name, counts, when);
          marker.bindPopup(popup).addTo(bixiLayer);
        });
      }).catch(function (err) {
        console.error(err);
        showBixiProblem();
      });
    }
    // A short message on the map when BIXI's feed cannot be reached
    function showBixiProblem() {
      const note = L.control({ position: 'topleft' });
      note.onAdd = function () {
        const div = L.DomUtil.create('div', 'legend map-error');
        div.setAttribute('role', 'status');
        div.textContent = 'BIXI is not available right now. Try again in a minute.';
        return div;
      };
      note.addTo(map);
      setTimeout(function () { note.remove(); }, 6000);
    }
    map.on('overlayadd', function (event) {
      if (event.layer === bixiLayer) drawBixi();
    });
    // ----- 16l. The layer box itself and the Year-round routes only checkbox -----
    // Collapse the layer list into an icon on phones so it doesn't cover the map
    const layerControl = L.control.layers(null, overlays, { collapsed: isPhone }).addTo(map);

    // "Year-round routes only" sits at the bottom of the layer box, so it adds no new box to the map
    const layerList = layerControl.getContainer().querySelector('.leaflet-control-layers-list');
    L.DomUtil.create('div', 'leaflet-control-layers-separator', layerList);
    const yearRoundLabel = L.DomUtil.create('label', 'year-round-filter', layerList);
    const yearRoundInput = L.DomUtil.create('input', '', yearRoundLabel);
    yearRoundInput.type = 'checkbox';
    yearRoundLabel.append(' Year-round routes only');

    yearRoundInput.addEventListener('change', function () {
      yearRoundOnly = yearRoundInput.checked;
      // Empty each layer and fill it again: addData runs the filter, which now reads yearRoundOnly
      Object.values(laneLayers).forEach(function (layer) {
        layer.clearLayers();
        layer.addData(data);
      });
      showStatus();
    });

    // ----- 16m. Pavement legend (only while the pavement layer is on) -----
    // Pavement legend: bottom-left, stacked above Report or suggest (the right side has the layer box and zoom)
    const legend = L.control({ position: 'bottomleft' });
    legend.onAdd = function () {
      const div = L.DomUtil.create('div', 'legend');
      const conditions = [
        ['Excellent', 'Excellent'],
        ['Bon', 'Good'],
        ['Moyen', 'Fair'],
        ['Mauvais', 'Poor'],
        ['Très mauvais', 'Very poor']
      ];

      div.innerHTML =
        '<strong>Pavement condition</strong>' +
        conditions.map(function ([value, label]) {
          return '<span class="legend-item"><i style="background:' + colourForPavement(value) + '"></i>' + label + '</span>';
        }).join('');

      return div;
    };
    map.on('overlayadd', function (event) {
      if (event.layer === pavementLayer) {
        legend.addTo(map);
      }
      if (event.layer === collisionGroup) {
        showCollisionsForZoom();   // hexagons or dots, depending on the zoom
      }
    });

    map.on('overlayremove', function (event) {
      if (event.layer === pavementLayer) {
        map.removeControl(legend);
      }
      if (event.layer === collisionGroup) {
        hexLegend.remove();
      }
    });

    // If you want to fit the map to the bounds of all bike lanes!!!:
    //const allBikeLanes = L.featureGroup(Object.values(laneLayers));
    //const bounds = allBikeLanes.getBounds();
    //if (bounds.isValid()) {
      //#map.fitBounds(bounds.pad(0.05)); 
   // }

    // ----- 16n. Status line (lane counts) -----
    // Status line (Data sources tab): how many segments each comfort layer holds right now
    function showStatus() {
      const status = document.getElementById('status');
      if (!status) return;
      function count(level) { return laneLayers[level].getLayers().length; }
      const total = count('separated') + count('painted') + count('shared');
      status.textContent =
        total.toLocaleString('en-CA') + ' bike-lane segments' + (yearRoundOnly ? ' open year-round' : '') + ': ' +
        count('separated').toLocaleString('en-CA') + ' separated from cars, ' +
        count('painted').toLocaleString('en-CA') + ' painted lanes, ' +
        count('shared').toLocaleString('en-CA') + ' shared with traffic.' +
        (repairData ? '' : ' Bike repair stations could not be loaded.');
    }
    showStatus();
  })
  // ======================================================================
  // == 17. IF THE DATA CANNOT LOAD: an error message on the map
  // ======================================================================
  .catch(function (err) {
    loadingBox.remove();   // loading failed: the error message below takes its place
    const message = 'The bike-lane data could not be loaded. Check your internet connection and reload the page.';
    const status = document.getElementById('status');
    if (status) {
      status.textContent = message;
    }

    // Show the same message on the map, where the reader is looking
    const errorBox = L.control({ position: 'topleft' });
    errorBox.onAdd = function () {
      const div = L.DomUtil.create('div', 'legend map-error');
      div.setAttribute('role', 'alert');
      div.textContent = message;
      return div;
    };
    errorBox.addTo(map);
    console.error(err);
  });
