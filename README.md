# Montréal Bike Map

[Link to the site](https://destinbb.github.io/GEOG464/site/) (landing page) · [Straight to the map](https://destinbb.github.io/GEOG464/site/map.html)

## Overview
This map helps people who are new to cycling in Montréal, or new to the city, find a more comfortable bike route suited to their needs. You can:
- **Plan a route** between two addresses and compare up to two routes by time, climbing, share separated from cars, pavement and collisions (the better one is marked on each line). The collisions along the route show as dots, and one button opens it in Google Maps for directions. Trips you ride often can be saved to **My routes**.
- **Click any lane** to see how comfortable it is (separated, painted or shared), whether it stays open in winter, and its slope.
- **See where bike collisions happen** (2017–2021), as hexagons across the city and as dots when you zoom in.
- **Find repair stations, rough pavement and live BIXI stations.**
- **Report problems or ideas** (construction, a missing lane) for other cyclists to see.

Built with Leaflet (JavaScript) and a Python notebook that cleans and joins the data. It runs in the browser on GitHub Pages; there is no server of my own.

## Contents
- [Overview](#overview) · [Limitations and next steps](#limitations-and-next-steps) · [Problems I ran into](#problems-i-ran-into)
- [The five sentences](#the-five-sentences) · Data receipts: [repair stations](#bike-repair-stations-data), [collisions](#bike-collisions-data), [slope](#elevation-slope-data), [BIXI](#bixi-data)
- [Run the project](#run-the-project)
- AI disclosures: [A3](#a3-ai-disclosure-process) · [A4](#a4-ai-disclosure-process)
- [A3 feature: pavement](#a3-feature-pavement-condition-index) · [Part 3: findings and one fix](#part-3-what-i-found-and-one-fix) · [What my map remembers](#what-my-map-remembers)
- [A4 feature: routes scored with my data](#a4-feature-routes-scored-with-my-data) · [how the code works](#a4-feature-how-the-code-works)
- [Heuristic review](#heuristic-review-what-i-changed-and-why): [0 landing page](#phase-0-landing-page) · [1 comfort levels](#phase-1-comfort-levels-and-a-year-round-filter) · [2 small fixes](#phase-2-small-fixes) · [3 less clutter](#phase-3-less-clutter-on-the-map) · [4 collisions](#phase-4-bike-collisions) · [5 slope](#phase-5-slope) · [6 phone layout](#phase-6-phone-layout) · [7 routes, collisions, BIXI](#phase-7-more-useful-routes-and-collisions) · [8 focus on the route](#phase-8-focus-on-the-route) · [9 my routes](#phase-9-my-routes)

## The five sentences

1. **Problem:** People who are new to cycling in Montréal, or new to the city, don't know which routes keep them away from cars, stay open in winter or are hilly, which makes planning a comfortable trip difficult.
2. **Audience:** Cyclists in Montréal who are new to biking or to the city and in search of comfortable bike routes.
3. **Core action:** Type a start and an end (or use My location), compare up to two routes by time, climbing, share separated from cars, pavement and collisions, pick one and open it in Google Maps to ride it; click any lane to see its comfort level, winter status and slope.
4. **Boundary:** The map scores routes suggested by an outside router (it cannot create a more protected route), covers the island of Montréal only, and does not give turn-by-turn directions itself (it hands the route to Google Maps, which may adjust it) or live conditions; collisions stop at 2021, pavement is from 2024, and slopes on bridges are not measured.
5. **Data:** City of Montréal bike network, pavement survey and collisions (CC BY 4.0); Natural Resources Canada lidar heights (Open Government Licence – Canada); OpenStreetMap repair stations (ODbL); routes and addresses from OpenStreetMap services (OSRM, Nominatim, Photon); Esri basemap. Details are in the data receipts below.

## A3 data:
The pavement layer uses ([Indicateurs de condition des chaussées du réseau routier]), published by the City of Montréal ([https://donnees.montreal.ca/dataset/condition-chaussees-reseau-routier#additional-info]), licensed under Creative Commons Attribution 4.0 International. Accessed October 23, 2026. I joined the pavement PCI condition category, score and survey date to the bike-network GeoJSON using ID_TRC, and only included matched records in the pavement overlay (5,248 street segments). These ratings describe surveyed street segments but may not represent the bike-lane surface itself.

## Limitations and next steps

**Limitations**
- **The routes come from an outside router (OSRM).** The map scores and compares them, but it can't make a more protected route itself.
- **Collisions stop at 2021**, and they are counts, not risk: busy streets have more collisions partly because more people cycle there.
- **Pavement is only known where a bike lane matched the city's street survey**, and it describes the street, not always the lane itself.
- **Slopes on bridges are not measured**, and lanes shorter than 50 m have no slope.
- **Repair stations come from OpenStreetMap volunteers**, so some may be missing or out of service.
- **Reports are not checked** before other readers see them.
- **BIXI and the address search are outside services.** If they are down, those parts stop working (the rest of the map still works).
- **Google Maps gives the directions.** The link passes the route's start, end and three points along it, but Google can still pick slightly different streets.
- **The map takes a few seconds to load** on a slow connection, because it loads all the data at the start.

**What I would do next**
- **Load faster:** only load collisions and slope when they are needed.
- **My own router** that prefers separated lanes, instead of only scoring someone else's routes.
- **Live routing directions** and audio directions to bring users from A to B
- **Bike shops and co-ops** added to the repair layer.
- **Check reports** (or let readers confirm them) and remove old ones automatically.
- **Newer collision data** when the city publishes years after 2021.
- **Fr button switch to change whole site to French

## Problems I ran into
- **Address suggestions showed nothing in an English browser.** Photon answers in the browser's language, and my island filter only knew the French name. Fixed by always asking for French (`lang=fr`).
- **A flat canal trip showed 11 m of climbing.** Tiny height errors added up. Fixed by only counting climbs over 2 m.
- **Bridges gave fake steep slopes.** The elevation model has no bridges. Fixed by not measuring lanes under 50 m, and noted as a limitation.
- **The collision data said "updated 2026" but ends in 2021.** I label it 2017–2021.
- **Hexagons couldn't be clicked when zoomed out.** The bike lanes were drawn on top and caught the clicks. Fixed by checking which hexagon contains the click point. My first test missed this because it opened the popup from code, not with a real click.
- **Collision dots were hidden under the route and couldn't be clicked.** Fixed by drawing them as markers above everything, only where you're looking so the map stays fast.
- **The dots were hard to see on the dark route.** Fixed by adding a white border.
- **The layer menu covered the legends.** Fixed by making the legends smaller and moving them to the bottom left.
- **Address suggestions stayed open over the route results after pressing Enter.** The list only closed when the box lost focus. Fixed by closing the list, and cancelling any search still on its way, when a route is planned.
- **Route 1 was labelled "most separated" when both routes were 0% separated.** On a tie the code just picked the first route. Fixed by only labelling a route that is actually ahead in the numbers shown.

## Bike repair stations data:
The repair stations layer uses bicycle repair station points from OpenStreetMap (https://www.openstreetmap.org), © OpenStreetMap contributors, licensed under the Open Database License (ODbL) (https://www.openstreetmap.org/copyright). Downloaded with Overpass Turbo (https://overpass-turbo.eu) using the query `node["amenity"="bicycle_repair_station"]` within the City of Montréal boundary (`admin_level=8`), and exported as GeoJSON to `data/repair_stations.geojson`. Accessed November 2, 2026. The file has 87 stations. I did not edit the data; the map shows each station's air pump, tools, opening hours and operator, and shows "not recorded" when a station has no value (only 27 of 87 list opening hours). OpenStreetMap is mapped by volunteers, so some stations may be missing, missing tools, moved or out of service.

## Bike collisions data:
The bike collisions layer uses the "Collisions routières" dataset (https://donnees.montreal.ca/dataset/collisions-routieres), published by the City of Montréal from police collision reports collected by the SAAQ, licensed under Creative Commons Attribution 4.0 International. Downloaded as CSV (82 MB, 218,272 collisions) on November 28, 2026. The portal says it was updated in August 2026, but the newest year in the file is 2021, so the map labels it 2012–2021 and shows 2017–2021. The raw CSV stays out of GitHub in `data/raw/` (see `.gitignore`); the notebook reads it and writes `data/bike_collisions.geojson` (0.81 MB). I kept collisions where a bike was involved (`nb_bicyclette` > 0 or a cyclist victim), from 2017 to 2021, with a good location accuracy rating (`LOC_COTE_PD` 1 or 2): 3,687 collisions (96 dropped for location accuracy). I kept the year, date, severity (translated to English), cyclists killed and injured, and street name, and did not change the locations. These are collision counts, not risk: a street with more collisions may simply have more people cycling on it, and 2020 and 2021 are lower, probably partly because of COVID.

## Elevation (slope) data:
HRDEM Mosaic (https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b), Natural Resources Canada, Open Government Licence – Canada, accessed November 28, 2026. Bare-ground heights from lidar; the notebook reads only Montreal from the link (no download). Bridges are not included, so slopes on bridges are not measured.

## BIXI data:
Live station data (locations, bikes, e-bikes and free docks) from BIXI Montréal's open data feed (GBFS, https://bixi.com/en/open-data/), read by the browser when the BIXI layer is turned on or a route is planned, and reused for a minute. Accessed November 29, 2026. Nothing is stored. If the feed is down, the map says BIXI is not available and everything else still works.


## AFTER A3 Demo
At my demo I felt like my site description could have been a bit more descriptive into what you can actually do with the website. 
After adding my second data layer, I feel like I really have to work on the core action of my website and add more usability features so a real user could actually plan a route based on their preferred parameters.  

## My neighbours 5 second answers: 
"This map is about the Montreal bicycle network. It maps different bike lanes based on whether they are physically protected from cars or not. It always maps the pavement condition of each route based on its Pavement Condition Index or PCI. Blue represents the network's protected routes while dark red represents the network's unprotected routes. For the pavement layer, the darkest colours represent the poorest pavement condition while the lightest represent the best" --- Thanks Lukas


## Run the project

1. Open the `GEOG464` folder in VS Code.
2. **Python environment:** the notebook uses the `geo_env` kernel with pandas, geopandas, pyproj and **rasterio** (for the slope cells). If rasterio is missing: `conda install -n geo_env -c conda-forge rasterio`.
3. **Collision data (only to rebuild it):** download the "Collisions routières" CSV from https://donnees.montreal.ca/dataset/collisions-routieres into `data/raw/`. It is 82 MB, so it is not on GitHub (see `.gitignore`); `data/bike_collisions.geojson` is already included.
4. Open `notebooks/TermProject.ipynb` and run every cell from top to bottom. It cleans the bike network, joins the pavement survey, keeps the bike collisions, and reads slope from NRCan's elevation model (about a minute, no download needed). Each step ends with checks (counts, shapes, Montreal extent, required fields, files under 5 MB).
5. Right-click `site/index.html` (the landing page) or `site/map.html` (the map) and choose **Open with Live Server**.

## How AI was used - green lane
How AI was used
I used GitHub Copilot with gpt-6-luna to help load and clean GeoJSON data from Données Québec's open-data portal. I filtered the data to include only features where VILLE_MTL = Oui, removed features with missing geometry or required fields, counted exclusions, and translated selected property keys from French to English. I also used the agent to separate protected and unprotected bike routes. I reviewed the filtered data to verify that routes were within Montréal, the translations preserved the original meaning, and segments were correctly classified.

### Later AI use (since October 30th) blue lane
I later used Claude Code (Claude Opus 5.5) to widen the data filter from VILLE_MTL = Oui to every route on the island of Montreal, including the linked municipalities such as Westmount and Dorval, and to update the notebook's checks and counts.

After usability testing showed that readers struggled to find themselves on the map and had no way to plan a trip, I used Claude Code to add a "Locate me" button (using the browser's location) and an A-to-B route planner that looks up addresses with Nominatim and gets a bike route from the FOSSGIS OSRM server, both using OpenStreetMap data. Claude Code tested both features in a headless browser at computer and phone width, and checked that the existing layers and neighbourhood search still worked.

### A3 AI disclosure (process)
Blue Lane

**Tool and model:**  Claude Opus 5.5 

**What I asked:** 
1) I asked Claude to join the pavement CSV to the bike lanes by their shared ID_TRC and translate all French names to English
2) I asked Claude to add popups for each segment that show the road's quality and PCI rating and a layer toggle that allows the layer to be turned on and off
3) I asked Claude to make the neighbourhood search report pavement condition for the borough's protected lanes, using tests 4–6 as the target

**What came back:**
1) Claude returned a new "bike_lanes_with_pavement.geojson" file 
2) Claude added popup windows to the pavement layer and added a layer toggle to the legend box
3) Claude added code to count borough's protected segments with a pavement record and the share in good or excellent condition. It leaves segments with no record out of the count instead of treating them as bad, and says "None have a pavement survey record" when there are none. It also made bike lane lines thicker on hover.

**What I kept or changed, and why:** 
I kept missing pavement data out of the score so readers don't mistake it for poor roads and the % rating  describing the street, not the bike-lane surface. 
Changed McGill location to downtown, as prior searches brought you to the West Island location 

**How my tests checked it:** I wrote tests 1–3 before any code (commit "A3 card and three tests, before any code", October 30), and tests 4–6 before the search-summary code (November 7; that commit was co-authored with Claude Code). Test 3, the edge case, checks that a route with no pavement match stays blue with its normal popup and no PCI score. Tests 4–6 check exact numbers for Verdun (277 / 167 / 69, 41%), Ville-Marie (263 / 226 / 61, 27%) and Pierrefonds-Roxboro (17 / 9 / 0, 0%). The Pierrefonds test checks that the page reports 0 out of 9 surveyed rather than "no data". 

**What stayed mine:**
I chose the pavement dataset and the ID_TRC join, the A3 card, the edge case and the decision that missing data is never shown as a score, test 3's example (Île-des-Sœurs), and checking each result on the map. I also decided to add a locate me feature and A to B route planning. I decided to restructure the page layout to show less information and put the locate me and A to B planning at the top of the site. 



### A4 AI disclosure (process)
**Tool:** Claude Code (Claude Opus 5.5), in VS Code, in the blue lane.

**What I asked for:** help to plan and build each step of my A4 feature (routes scored with my own data) and the changes from my heuristic review: a landing page, comfort levels, small usability fixes, less clutter, bike collision and slope data, a phone layout, later collision hexagons, "better route" marks and live BIXI stations, and finally focusing the map on a planned route, a Google Maps link for directions and saving routes (My routes). I asked it to explain where every change went and how to test it, and to confirm with me before each step.

**What came back:** a plan for each phase, the code and notebook cells, test cases for my README, and checks it ran itself (counting the data separately in Python, and opening the map in a hidden browser at computer and phone size).

**What I accepted, changed or rejected:**
- I accepted scoring routes with my own data, the comfort levels and the year-round filter.
- I rejected the grey and CARTO basemaps: CARTO needed an account and showed a watermark, and I chose Esri World Topographic after comparing six options. I also rejected icons in the route details, a "Start route" button (the map does not give directions itself), a "Prefer" option for choosing routes, and the one-sentence route comparison (I removed it so everything is in Details).
- The AI did not rewrite any whole files. Every change was a targeted edit made using prompts from course material. Every change was approved and tested by me. I used the AI to draft tests and fix spelling and grammar. Claude code wrote all the code for the map plus the on-map text. 
- I decided to remove the neighbourhood search, because my usability testers preferred address search, and to remove the info tabs and the "Show pavement" button from the map page to keep it clearer (the AI suggested moving the AI disclosure to the landing page; I kept it in this README only) 
- I chose a height grid so every route shows its climb for slope, "Report or suggest" and "cyclists" as wording, and all the page design and layout features. 
- For collision dots on top of routes, the AI showed a grey, a red-ringed and a teal option; I rejected the red ring because it looked like the BIXI stations and chose teal shades by severity.
- Phases 8 and 9 (focus on the route, collision dots along the route, the Google Maps link, and My routes with names like "Home to school") and the numbered section labels in the code were also written by the AI. I chose which features to build, asked for "Remove route" instead of ×, and for Clear route to empty the address boxes.

**How my tests checked it:** I wrote the tests in this README and committed them before each step's code. Testing caught real problems; they are listed in [Problems I ran into](#problems-i-ran-into).

**What stayed mine:** the audience and the question the map answers, the order of the work, every design choice and ideas of the webpage. Every dataset, running and recording tests and writing is mine. 
# A3 feature: Pavement Condition Index
For A3 I added the Pavement Condition Index so my reader can see the road condition of each potential bike route. 
It has depth because it displays the pavement condition of specific roads in Montreal. 
I will know it works when: I can turn on the pavement layer switcher and examine each road segment based on its PCI rating. 
My edge case is a bicycle route segment with no matching pavement condition record. Since the bicycle network and pavement condition datasets are separate sources joined using ID_TRC, not every bicycle route necessarily has corresponding pavement information. The bicycle route should remain visible on the map with its normal popup, and no pavement line should be drawn for it. Missing data is never shown as a score, so readers won't mistake it for poor road conditions.


# Tests
Test 1: turn on the layer switcher for PCI in the legend
-Expected: PCI layer loads and displays the road's pavement condition rating 
Test 2: Click a segment of road to view its pavement condition
-Expected: the pop-up opens and displays the segment's PCI score and rating 
Test 3: A bike route with no pavement match. With the pavement layer on, I zoom in and find any protected route that still displays as blue. It has no record in the pavement survey, either because its ID_TRC is 0 (189 protected routes) or because its ID_TRC is not in the survey (484 protected routes). Example: the dedicated path at the south tip of Île-des-Sœurs, Verdun, which has ID_TRC 0.
-Expected: the path stays blue with no pavement colour over it, the normal popup opens with no PCI score, and no errors come from app.js
-Result: PCI layer is not displayed over Île-des-Sœurs route, but popup still displays route information

## A3 feature, part 2: pavement summary in the neighbourhood search
Test 4: I search "Verdun".
-Expected: the map zooms to Verdun and the box says "277 protected segments in Verdun. 167 have a pavement survey record; 69 of those (41%) are in good or excellent condition."
Test 5: I search "ville marie".
-Expected: "263 protected segments in Ville-Marie. 226 have a pavement survey record; 61 of those (27%) are in good or excellent condition."
Test 6: A neighbourhood where no surveyed segment is in good condition. I search "Pierrefonds".
-Expected: "17 protected segments in Pierrefonds-Roxboro. 9 have a pavement survey record; 0 of those (0%) are in good or excellent condition." The page says 0 out of 9 surveyed, not "no data", and there are no console errors.

## A3 feature: how the code works

Line numbers are for `site/app.js` and the notebook as of November 13, 2026.

| Lines | What they do |
| --- | --- |
| Notebook cells 13–18 (`notebooks/TermProject.ipynb`) | Joins the pavement CSV to the bike lanes by ID_TRC and writes `bike_lanes_with_pavement.geojson`. Joins the 2 data layers by their shared ID_TRC |
| [site/app.js:269-286](site/app.js#L269-L286) | Pavement colours, English names for the French condition categories, and `colourForPavement`. Translates French condition category names to English and assigns a colour to each of the 5 levels of pavement conditions |
| [site/app.js:372-388](site/app.js#L372-L388) | The pavement layer: line colour from the condition, and the popup with PCI score and survey date. Popups show condition of the surveyed pavement and give PCI score, with 0 being the worst and 100 being the best |
| [site/app.js:429-459](site/app.js#L429-L459) | The pavement legend, shown only while the pavement layer is on. Only displays the pavement layer when the toggle is turned on
| [site/app.js:533-551](site/app.js#L533-L551) | The pavement summary in the neighbourhood search. Gives a summary of the total number of streets surveyed in the neighbourhood and gives the % of streets that have a good or excellent condition 

**One thing I do not yet fully understand:** how I can display the Pavement data alongside the protected routes without the 2 covering each other 

 ## Pre-flight report (Lab 7)
| Check | Result | What I did |
| --- | --- | --- |
| 1. Cold start | fault:console showed "favicon.ico Failed to load resource: 404" on a fresh private-window load; the map and data loaded fine| fixed in commit "Add bike icon to favicon to stop 404 in console"|
| 2. Read every label| Pass| |
| 3. Ask twice |Fault:typing "l" said "2088 protected segments in Ahuntsic-Cartierville" (that borough has 311); "la" said "887 in Saint-Laurent" (it has 30); "le" said "1433 in Ahuntsic-Cartierville". The map zoomed out to several boroughs at once. A partial name matches many boroughs, but the message names only the first. | fixed in commit: Search lists matching boroughs instead of a mixed count: when a search matches more than one borough, the box lists them and asks the reader to type more, and the map doesn't move. Retested: "la" lists 6 boroughs; "Verdun" says 277|
| 4. The edge | Fault:(a) an empty search said "No protected routes found for ". (b) Only the exact hyphenated spelling "Montreal-nord" worked: "montreal nord" and "plateau mont royal" said "No protected routes found", although those boroughs have 40 and 201. |fixed in commit "Search ignores hyphens, spaces and apostrophes": "montreal nord", "plateau mont royal" and "cote des neiges" now find their boroughs. Retested on the live site.
| 5. The data does not come | Fault: with bike_lanes_clean_english.geojson blocked, the map showed with no data and no message nearby. The only message was in the status line at the bottom of the text column, and it told the reader to "Open the console (F12)". The search box was still there, and pressing Search reloaded the page. | fixed in commit by adding catch: "Show data-load error on the map and hide search": a plain-language message now appears on the map and the search box is hidden. Retested by blocking the file again.|
| 6. On a phone (size view and my phone) |Fault: Major further mobile optimization to be done | |
| 7. Mouse in my pocket | Pass| |
| 8. Accessibility audit |Pass: Lighthouse Accessibility 100 on the live site; no red or orange items. | |

## Part 3: what I found, and one fix

**Evidence:** In both rounds 1 and 2, the testers tried to find routes by searching by neighbourhood. When no routes were returned, the testers said that it would be much easier if they could locate themselves on the map and search by location.

**Severity:** 3, each time the tester tried to identify routes by typing in their neighbourhood, the search returned "No protected routes found" which stopped them from completing the task. Testers had to manually zoom into the neighbourhoods to find routes. 

**My change:** Added a search by Location and locate me option to the search bar, which allows users to input a specific address or locate themselves on the map

**Recheck:** Asked Andre to type in a location for A and a location for B the search returned:  "5035, Rue de Bellechasse, Rosemont. B: 5481-5483, Avenue Van Horne, Côte-des-Neiges–Notre-Dame-de-Grâce. 12.8 km, about 61 min by bike (black line). The route prefers bike paths but does not pick protected lanes on purpose: blue lines along it are protected". The site also showed the route in a black line with A and B as pins on the map

**Before:**

![Before: the map with only the neighbourhood search](images/before.png)

**After:**

![After: a bike route planned from rue de Bellechasse to avenue Van Horne](images/after.png)


## What my map remembers 
The map remembers where the reader left it (place and zoom), the repair stations save to "My repair stations", the trips saved to "My routes", and the points readers can add to report problems and ideas. 
A cyclist planning routes over several visits can come back to the same routes, area and saved stations without searching again, and shared reports let cyclists warn
each other about construction or problems on a route.

***Where it is kept***
- The map view, saved repair stations and saved routes are personal: they are stored in the reader's own browser (localStorage), on their own device. Nobody else sees them. A saved route keeps only its two places (the box text, the point and its name) and the name the reader gives it (e.g. "Home to school"), up to 10 routes. 
- Added points are shared: they are stored in my Firebase database (northamerica-northeast1 (Montréal)) and every reader sees them. Each point keeps only its location, category, a note of up to 80 characters, an anonymous browser id and a time. No names. I will delete the database on 31 December 2026, after the course.

**How to clear it**
- Map view: press *Reset view* at the top left of the map.
- A saved station: open its popup and press **Saved (remove)**.
- A saved route: open **My routes** under Plan route and press **Remove route** next to it.
- A point they added: open it and press delete (readers can only delete their own points).
- Everything personal at once: clear this site's data in their browser settings. 

**Which file does the work:** `remember.js` saves the view and the saved stations; `app.js` (section 13b) saves My routes with remember.js's storage helpers; `memory.js`
saves the shared points to Firebase. 

**One thing I understand:** localStorage is kept per website, so destinbb.github.io and Live Server have separate saved lists.

## A4 feature: routes scored with my data

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 1 | A longer trip: Oratoire Saint-Joseph → Marché Jean-Talon | Two routes drawn: one solid, one grey dashed. Two buttons with scores; labels "fastest" and "most protected" (one route can have both). The map starts on the most protected. Clicking the other button switches the solid line. | Passed: Nov 25. Route 1 (fastest, most protected): 6.4 km, about 35min, 15% on protected lanes, 0.1 kms on poor pavement, 6 repair stations within 200m. Route 2: 6.8 kms, about 36 min, 8% on protected lanes, 0.5km on poor pavment, 2 repair stations within 200m |
| 2 | A short trip: Hall Building → Parc La Fontaine | One route with its scores, no labels, and "The router found only one route for this trip." |Failed as written: the router returned 2 routes (see "How the router works"), because almost every trip gets an alternative. Route 1 (fastest, most protected): 4.5 km, about 25min, 32% on protected lanes, 0.2 on poor pavement, 3 repair stations within 200m. Route 2: 4.3km, about 27 min, 12% on protected lanes, 0.4 km on poor pavement, 2 repair stations within 200m. Fastest means shorest time not distance |
|2.5| Even shorter route: 8536 av de Gaspé -> Parc Jarry | one route with score.... | Failed as written: Route 1 (fastest, most protected): 1.6 km, about 11 min, 0% on protected lanes, 0.0 km on poor pavement, 0 repair stations within 200 m.  Route 2: 1.6 km, about 11 min, 0% on protected lanes, 0.0 km on poor pavement, 0 repair stations within 200 m. See how the router works |
| 3 | Edge: a trip on streets with no protected lanes | "0% on protected lanes", no error in the console. |Passed: A: 138, Avenue Beverley, Mount Royal. B: 66, Avenue Vivian, Mount Royal. Route 1: 0.4 km, about 2 min, 0 % on protected lanes, 0 km on poor pavement, 0 repair stations within 200m. The router found only one route for this trip.|
| 4 | Add a "Something is wrong" point right on route 1's line, note "Test". Plan the trip again. | The warning lists "Test". |Passed: Reported by readers within 50 m of this route: "Test" displayed under route.  |
| 5 | Edge: add a point about 300 m from the route from 4. Plan again. | Not listed. | Only Test is listed|
| 6 | Edge: a point with the note (`<b>hi</b>`) on the route | Shown as the plain text (`<b>hi</b>`), not in bold, so readers' notes can't add HTML. |The warning shows  <b>hi</b> as plain text, not in bold.|
| 7 | Edge: DevTools → Network → "Slow 3G", reload, and plan a route straight away | The route shows with "not scored yet", and no error. |Passed:A: 8536, Avenue De Gaspé, Villeray. B: Parc Jarry, 205, Villeray–Saint-Michel–Parc-Extension. Finish |

### How the router works (roughly)
Planning a route uses two outside services and then the map's data:

1. **Finding the addresses (Nominatim).** The From and To text is sent to Nominatim, OpenStreetMap's address search, limited to the island of Montreal. It returns a point (latitude and longitude) for each address.

2. **Finding the routes (OSRM, bike profile).** The two points are sent to routing.openstreetmap.de, which runs OSRM on OpenStreetMap's street network. OSRM treats the streets as a network of connected pieces. Its bike profile gives each piece a riding speed depending on what kind of street it is (bike paths and quiet streets are preferred, busy roads are slower, motorways are not allowed, one-way rules apply), and it searches for the path with the shortest riding time. It uses shortcuts it worked out in advance, so it does not have to check every street on every request.

3. **Alternatives.** The map asks for alternatives (`alternatives=true`), which allows at most one extra route. OSRM does not just return the second-shortest path, which would usually be the best route with a small detour around one block. Roughly, an alternative has to pass three tests:
   - it is not much longer than the best route (about 25% at most);
   - it does not share most of its streets with the best route;
   - it has no pointless detours: every part of it is itself a sensible way to ride.

   If a path passes all three, the router returns two routes; if none does, it returns one. On Montreal's street grid there is almost always a parallel street of nearly the same length, so most trips get two routes, even trips under 1 km (1455 boulevard De Maisonneuve Ouest → Musée des beaux-arts: 564 m and 815 m). When one path clearly beats every other, the router returns only one, for example 1455 boulevard De Maisonneuve Ouest → Centre Bell (about 1.1 km). On short trips a detour is a bigger share of the trip, so single routes turned up mostly among short downtown trips, but not all of them. (These thresholds are how OSRM is generally described, not settings I could check on this exact server.)

4. **Scoring with my data.** My map then scores every route it received: the % on protected lanes, km on poor pavement, repair stations within 200 m and problems readers reported within 50 m. It starts on the most protected route.

**What this means for my feature:** my map can only choose among the routes the router suggests. It cannot find a more protected route the router did not offer, for example one 40% longer but fully on protected lanes. When the router returns one route, the page says so instead of inventing a choice. Making my own router from my bike-lane network would remove this limit, but it is a much bigger project.

### Searching: address suggestions
After 3 letters and a short pause, the From and To boxes suggest up to 5 places from **Photon**, an OpenStreetMap search made for search-as-you-type (Nominatim's usage rules do not allow it). Only places on the island of Montreal are kept. A chosen suggestion already has its point, so it is not looked up again; text typed without choosing a suggestion is still looked up with Nominatim. "My location" is always the first suggestion in the From box.

**Found in testing:** the suggestions worked in my first tests but showed nothing in my own browser. Photon answers in the browser's language, and my island check only knew the French name ("Agglomération de Montréal"); an English browser gets "Urban agglomeration of Montreal", so every result was filtered out. Fixed by always asking Photon for French names (`lang=fr`).

**Limitation:** suggestions are always in French (e.g. "Montréal", "Rue Sainte-Catherine Ouest"), even for English-speaking readers.



## A4 feature: how the code works

Line numbers are for `site/app.js` and the notebook as of December 1, 2026 (after Phase 9). The section numbers match the labels in the code (search `== 9.` in app.js).

| Lines | What they do |
| --- | --- |
| [site/app.js:1211-1263](site/app.js#L1211-L1263) (section 13) | Pressing **Plan route**. Finds both ends (My location, a picked suggestion, or an address looked up with Nominatim), waits 1 second between Nominatim requests as its rules ask, gets the routes, then shows them. |
| [site/app.js:229-283](site/app.js#L229-L283) (section 6) | `findPlace` turns an address into a point on the island; `findBikeRoute` asks the OSRM bike router for up to two routes (`alternatives=true`), with the street name of each turn (`steps=true`). |
| [site/app.js:1010-1192](site/app.js#L1010-L1192) (section 12) | Address suggestions from Photon under the From and To boxes, with the mouse, touch or keyboard. Planning a route closes the list and cancels any search still on its way ([1165-1171](site/app.js#L1165-L1171)). |
| [site/app.js:86-107](site/app.js#L86-L107) (section 4) | `comfortLevel` sorts a lane into separated from cars, painted lane or shared with traffic from how it is built (`facility_type`), because the city's "protected" field really means protected and open all winter. |
| [site/app.js:292-367](site/app.js#L292-L367) (section 7) | The measuring tools. `toMetres` turns longitude and latitude into metres; `distanceToSegment` and `distanceToLine` find how far a point is from a line; `buildLaneIndex` prepares every lane once (its points in metres, a box around it, its comfort level, winter status and pavement); `checkPoints` puts a point every 20 m along a route. |
| [site/app.js:372-426](site/app.js#L372-L426) (section 8) | `heightAt` reads the height at a point from the 40 m grid; `routeClimb` adds up the climbing along the route (only rises of 2 m or more count, so small errors in the heights do not add up) and finds the steepest 100 m and where it is. |
| [site/app.js:431-561](site/app.js#L431-L561) (section 9) | `streetNamer` finds which street a check point is on from the router's turns; `slopeLevel` turns a slope into words (gentle, moderate, steep, very steep). `scoreRoute`: for each 20 m check point it finds the nearest lane within 15 m, then counts the % separated from cars, % painted, % riding with cars, % open year-round and km on poor pavement (and the street with the most of it). It also counts repair stations within 200 m, bike collisions within 25 m (and the street with the most), and problems reported by cyclists within 50 m. |
| [site/app.js:588-925](site/app.js#L588-L925) (section 10) | `showRoutes` scores every route, labels the fastest, the most separated and the flattest (only when one is really ahead, not on a tie), draws the chosen route dark and the other dashed, and writes one short button per route with a **Details** list that marks the better route on each line "(better)". It starts on the most separated route, and ends with the nearest BIXI bike to A and free dock to B and a safety reminder. |
| [site/app.js:206-214](site/app.js#L206-L214) and [624-631](site/app.js#L624-L631) (sections 6, 10) | Focus on the route: `setRouteFocus` fades the other layers while a route is shown (the `.route-focus` rule in style.css), and the collisions within 25 m of the chosen route are drawn as dots, even when the collision layer is off. Clear route undoes both. |
| [site/app.js:566-586](site/app.js#L566-L586) and [748-757](site/app.js#L748-L757) (section 10) | `googleMapsLink` makes the **Navigate in Google Maps** link: cycling directions from A to B through 3 points spread along my route, so Google stays close to it. |
| [site/app.js:1265-1370](site/app.js#L1265-L1370) and [759-806](site/app.js#L759-L806) (sections 13b, 10) | **My routes**: "☆ Save route" opens a name box ("Home to school") and keeps the trip (its two places and that name) in this browser (localStorage, up to 10); the My routes list under Plan route plans a saved trip again with one tap (fresh scores, collisions and BIXI), and **Remove route** deletes it. |
| [site/app.js:936-955](site/app.js#L936-L955) (section 11) | On phones, the route form is a panel over the map that folds down to one line after planning, so the route stays visible. |
| [site/app.js:1415-1436](site/app.js#L1415-L1436) and [1519-1528](site/app.js#L1519-L1528) (sections 14, 16a) | Loading the height grid, and giving the route scoring the lanes, repair stations, collisions and heights once the data arrives. If the collisions or heights fail to load, routes are still scored without them. |
| [site/app.js:1649-1777](site/app.js#L1649-L1777) (sections 16f–16h) | Collisions: at city zoom, 250 m hexagons shaded by how many collisions each holds, with a legend; from street level (zoom 15) the individual collisions as small markers that sit above the planned route and can be clicked (only those in view are drawn). One layer box entry switches between them as you zoom. Clicking a hexagon is handled by the map (`insideRing` finds the hexagon under the click), because the lanes' canvas sits on top. |
| [site/app.js:1442-1472](site/app.js#L1442-L1472) and [1807-1848](site/app.js#L1807-L1848) (sections 15, 16k) | BIXI: `loadBixi` reads BIXI's live feed (reused for a minute) and joins each station's location to its bikes and free docks; the BIXI layer draws them, with a message if the feed is down. |
| Notebook sections 6, 7 and 8 (`notebooks/TermProject.ipynb`) | Section 6 keeps the 3,687 bike collisions from 2017–2021 and writes `bike_collisions.geojson`. Section 7 reads Montreal's heights from NRCan's elevation model, adds each lane's slope, and saves the 40 m height grid for route climbing. Section 8 groups the collisions into 250 m hexagons (EPSG:32188) and writes `collision_hexes.geojson`. Each ends with checks. |

**One thing I do not yet fully understand:** I don't understand why the bike lanes canvas catches clicks meant for hexagons. but now I understand, all the bike lanes are drawn on one big transparent layer that sits above the hexagons, so it catches every click, even on empty spots, and doesn't pass it down. I now understand the fix but not hy Leaflet's canvas doesn't pass clicks down to the layers below it
I don't understand the toMet
# Heuristic review: what I changed and why
A review of my map against Nielsen's 10 usability heuristics found that my map's colours did not mean what a cyclist expects: the city's `protected` field (`PROTEGE_4S`) behaves like "protected **and** kept open all winter". 2,561 of the 2,565 "protected" segments are also year-round, while 1,027 dedicated bike paths and 521 multi-use trails (no cars at all, e.g. the Lachine Canal) show as "not identified as protected". I am fixing this and the other findings in phases, each tested and committed on its own.

| # | Finding | Heuristic | Status | Phase |
| --- | --- | --- | --- | --- |
| 1 | No landing page; the map opens with no explanation | Help and documentation | Planned | 0 |
| 2 | "Protected" really means protected and year-round; colour lanes by comfort level (separated from cars, painted lane, shared with traffic) from `facility_type` | Match with the real world | Planned | 1 |
| 3 | Add a "Year-round routes only" filter using `year_round` | Flexibility and efficiency | Planned | 1 |
| 4 | Permanent small legend for lane types (today only the pavement legend appears, and only when that layer is on) | Recognition rather than recall | Planned | 1 |
| 5 | Loading message hidden in a panel; show a spinner on the map | Visibility of system status | Planned | 2 |
| 6 | Popups: lengths over 1,000 m in km; plain words instead of "PCI" and "ID_TRC" | Match with the real world | Planned | 2 |
| 7 | Clear route button; Esc closes the info tabs; swap A/B button | User control and freedom | Planned | 2 |
| 8 | Report colours (#1f77b4, #1b1b9e) too close to the lanes' blue | Consistency and standards | Planned | 2 |
| 9 | Too many boxes on the map: move the hint off the map, a "Show pavement" switch, fold "Add a point" into one button, show "My repair stations" only once something is saved, lighter basemap | Aesthetic and minimalist design | Planned | 3 |
| 10 | Suggestions as you type, limited to Montreal | Error prevention | Done (address suggestions, see above) | – |
| 11 | Say why routing failed and what to try | Help users recover from errors | Done already ("Could not find … Try a street address, e.g. …") | – |
| 12 | Enter in the To box plans the route | Flexibility and efficiency | Done already (the route boxes are a form) | – |
| 13 | Collision data: how many collisions lie along each route | New data | Planned | 4 |
| 14 | Slope: how steep each street or route is (%), e.g. near Mont-Royal | New data | Planned | 5 |
| 15 | Phone layout needs serious work: the controls crowd the map on a small screen | Aesthetic and minimalist design | Planned | 6 |

## Phase 0: landing page
The site now opens on a landing page (`site/index.html`) that says who the map is for, what it can do and how to read it, with buttons to the map. The map itself moved to `site/map.html`.

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 0.1 | Open the live link https://destinbb.github.io/GEOG464/site/ | The landing page opens, with a screenshot of the map and no broken image. | Passed|
| 0.2 | Press each "Open the map" / "Try it now" button and the "Skip to the map" link (Tab key from the top of the page) | Each one opens the map. |Passed |
| 0.3 | Before the change, save a repair station and move the map; after the change, open the map | The saved station and the last view are still there (they are stored per folder, and the folder did not change). | Passed|
| 0.4 | Read the landing page text against the map | Nothing promises what the map does not do: at most two routes, and the privacy note names Photon, Nominatim and OSRM. | Passed|
| 0.5 | Open the landing page on a phone | One column, readable, no sideways scrolling. | Passed (Nov 28): one column, no sideways scrolling at 390 and 360 px wide. |
| 0.6 | Lighthouse Accessibility on the landing page | 100, or a list of what to fix. | Passed (Nov 28): 100 on the landing page and the map page (after adding a main landmark and bigger tap targets to the map page). |
| 0.7 | On the map, press "← Back to home" (also with Tab and Enter) | The landing page opens; the browser's back button returns to the map. |Passed |

## Phase 1: comfort levels and a year-round filter
**The finding:** the map split the lanes by the city's `protected` field (`PROTEGE_4S`). 2,561 of the 2,565 "protected" segments are also year-round, so the field behaves like "protected **and** kept open all winter". As a result, 1,027 dedicated bike paths and 521 multi-use trails with no cars at all (including 147 dedicated paths in Le Sud-Ouest and Lachine, along the Lachine Canal) showed as dashed pink "not identified as protected", while 58 painted lanes and 16 shared roadways showed as protected.

**The change:** lanes are now coloured by **how they are built** (`facility_type`), in three comfort levels, and winter is a separate question with its own checkbox.

| Comfort level | Facility types | Segments | Year-round | Style |
| --- | --- | --- | --- | --- |
| Separated from cars | dedicated bike path, on-street protected lane, sidewalk-level path, multi-use trail | 4,549 | 2,653 | thick solid dark blue |
| Painted lane | bike lane (*bande cyclable*) | 2,413 | 2,058 | medium solid light blue |
| Shared with traffic | designated roadway, bicycle street, shared bus-bike lane | 2,521 | 2,089 | thin dashed pink (off at the start) |

**Limits:** some "separated" lanes are only separated in summer (450 on-street protected lanes are not protected all year, probably because their bollards come out in winter), which is what the year-round checkbox is for. Multi-use trails are separated from cars but shared with people walking.

**What changed with it:** the neighbourhood search, its pavement summary and the route scores now use "separated from cars" instead of the city's `protected` field, so my A3 test numbers changed. The A3 results above are kept as a record of what the map did then (Verdun: 277 protected segments; now 323 separated from cars).

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 1.1 | Find the Lachine Canal path in Le Sud-Ouest and click it | Thick dark blue; popup says "Comfort: Separated from cars". |Passed |
| 1.2 | Turn on all three lane layers and click a *bande cyclable* (bike lane) | Light blue; popup says "Comfort: Painted lane". |Passed |
| 1.3 | Load the map and open the Data sources tab | Status: 9,483 segments: 4,549 separated from cars, 2,413 painted lanes, 2,521 shared with traffic. | Passed at the time; the tabs were removed in Phase 6. |
| 1.4 | Tick "Year-round routes only" | Status: 2,653 / 2,058 / 2,089; seasonal lines disappear. Untick: back to the numbers in 1.3. | Passed at the time; the status line went with the tabs in Phase 6 (the checkbox still works). |
| 1.5 | Search "Verdun" | "323 segments separated from cars in Verdun. 188 have a pavement survey record; 77 of those (41%) are in good or excellent condition." | Passed at the time; the neighbourhood search was removed in Phase 6. |
| 1.6 | Search "Ville-Marie", then "Pierrefonds" | 411 / 255 / 71 (28%), then 236 / 91 / 27 (30%). | Passed at the time; the neighbourhood search was removed in Phase 6. |
| 1.7 | Plan Oratoire Saint-Joseph → Marché Jean-Talon | Route buttons show "% separated from cars", "% on painted lanes" and "% open year-round", and the label "most separated". | Passed|
| 1.8 | Press Tab through the layer box | The "Year-round routes only" checkbox can be reached and ticked with the keyboard. |Passed |
| 1.9 | Compare the landing page legend and the "How to use" tab with the map | Same three levels, colours and words. |Passed |

## Phase 2: small fixes
Four small changes from the heuristic review:
- **2.1 Loading message on the map** (visibility of system status): the only loading message was hidden in the closed Data sources tab, so the map looked empty for a few seconds. A small box with a spinner and "Loading bike data…" now shows on the map until the data arrives.
- **2.2 Plain words in popups** (match with the real world): lengths of 1,000 m or more show in km (30 segments are over 1 km; the longest is 2,406 m), "PCI score" becomes "Pavement score: 75 out of 100", and "ID_TRC" becomes "the city's street segment number" outside the Data sources tab.
- **2.3 Clear route, Esc and Swap** (user control and freedom): a "Clear route" button removes a drawn route but keeps the addresses; Esc closes an open info tab; a "⇅ Swap" button swaps From and To.
- **2.4 Report points that do not look like lanes** (consistency and standards): the report colours (#1f77b4 and #1b1b9e) looked like the painted and separated lanes. Each report type now has its own shape, symbol and colour: orange triangle "!" (route variability, construction), red square "✕" (something is wrong), purple circle with a lightbulb (idea).

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 2.1a | DevTools, Network, "Slow 3G", reload the map | A box with a spinner and "Loading bike lanes…" shows on the map until the lanes appear, then disappears. |Passed, also displays spinner with no throttling option when refreshing page |
| 2.1b | Block `bike_lanes_clean_english.geojson` in DevTools and reload | The loading box disappears and the error message "The bike-lane data could not be loaded…" shows instead. | Passed|
| 2.2a | Click a lane over 1 km long (e.g. a long multi-use trail) and a short one | The long one shows its length in km (e.g. "2.4 km"); the short one in m (e.g. "326 m"). |Passed |
| 2.2b | Turn on Pavement condition and click a segment | "Pavement score: [42] out of 100 (higher is better)" and "Surveyed: [2024-10-03]"; no "PCI" or "ID_TRC" in the popups or the How to use tab. | Passed|
| 2.3a | Plan a route, then press "Clear route" | The lines, pins and results disappear; the From and To addresses stay. |Passed (changed in Phase 9: Clear route now also empties the boxes; each box's × clears one address) |
| 2.3b | Open the "How to use" tab, then press Esc | The tab closes and the keyboard focus is back on its button. With a suggestion list open, Esc closes only the list. | Passed at the time; the tabs were removed in Phase 6 (Esc still closes a suggestion list). |
| 2.3c | Type a From and a To, press "⇅ Swap", then Plan route | From and To change places, and the route is planned in the other direction. | Passed|
| 2.4a | Add one point of each type | An orange triangle "!", a red square "✕" and a purple circle with a lightbulb; none looks like a lane colour. The panel key shows the same shapes. | Passed|
| 2.4b | Open each new point's popup | Its category and note show, and "Delete my point" still works. | Passed|
| 2.5 | Turn on "Bike repair stations", click one, save it to My repair stations, then click it in that list | Each station is a white wrench on a green circle; the popup opens as before; the saved station zooms and opens from the list. The layer box swatch and the landing page legend show a wrench too. | Passed|

## Phase 3: less clutter on the map
Review item 9 (aesthetic and minimalist design): five boxes covered the map (Reset view, a large hint and search box, an empty "My repair stations" box, the layer box and the large "Add a point" panel), on top of a busy grey basemap.
- **3.1 Hint off the map:** "Click any route for its details. Turn on Pavement condition (top right)…" is removed from the map; the landing page and the How to use tab already say it, and 3.2 replaces the pavement half. The neighbourhood search stays as one line.
- **3.2 "Show pavement" button:** a small button under Reset view turns the pavement layer on and off ("Show pavement" / "Hide pavement") and stays in step with the layer box. (Later removed to keep the map clearer; the layer box turns pavement on and off.)
- **3.3 "Report or suggest":** the Add a point panel starts folded as one button; pressing it opens the full panel. The status line ("Shared: 3 points", or an error) stays visible next to the button.
- **3.4 "My repair stations" only once something is saved:** the box is hidden while nothing is saved.
- **3.5 New basemap:** I first tried CARTO Positron, but it now needs an account, so I compared six free basemaps instead and chose **Esri World Topographic**. Its colours (green parks, blue water) make the bike lanes stand out, and it shows hills for the slope phase later.

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 3.1 | Open the map | No "Click any route…" hint on the map; the neighbourhood search is one line with its button. | Passed|
| 3.2 | Press "Show pavement", then untick "Pavement condition" in the layer box | The pavement layer and its legend appear and the button says "Hide pavement"; after unticking, both are gone and the button says "Show pavement" again. | Passed|
| 3.3 | Open the map, press "Report or suggest", add a point, press it again | It starts folded with the status visible; it opens to the full panel; adding a point still works; it folds again. With the keyboard, Tab and Enter open and close it. |Passed |
| 3.4 | Open the map with nothing saved, save a repair station, then remove it | No "My repair stations" box at first; it appears after saving; it disappears again after removing the last station. | Passed|
| 3.5 | Compare the before and after screenshots | The lanes stand out more on the new basemap; the map credits Esri. | |
| 3.6 | Count the boxes on the map | Before: five boxes. After: Reset view, Show pavement, a one-line search, the layer box and one "Report or suggest" button. | |

## Phase 4: bike collisions
**The data:** [Collisions routières](https://donnees.montreal.ca/dataset/collisions-routieres), City of Montréal (police collision reports from the SAAQ), licensed under CC BY 4.0, accessed November 28, 2026. The portal says it was updated in August 2026, but **the newest year in the file is 2021**, so the map says "2017–2021" everywhere.

**The cleaning (notebook):** the raw CSV (218,272 collisions, 82 MB) stays out of GitHub in `data/raw/` (see `.gitignore`); to rebuild, download the CSV from the link above into `data/raw/`. The notebook keeps collisions where **a bike was involved** (`nb_bicyclette` > 0 or a cyclist victim), from **2017 to 2021**, with a good location accuracy rating (`LOC_COTE_PD` 1 or 2), and writes `data/bike_collisions.geojson` with the year, date, severity in English, cyclists killed and injured, and street.

| | Count |
| --- | --- |
| Collisions with a bike involved, 2012–2021 | 8,685 |
| … 2017–2021 | 3,783 |
| … with a good location (kept) | **3,687** (96 dropped) |
| By year (kept) | 2017: 917 · 2018: 771 · 2019: 709 · 2020: 588 · 2021: 702 |
| By severity (kept) | Fatal 12 · Serious injury 107 · Minor injury 2,726 · Property damage only 842 |
| Cyclists killed / injured (kept) | 12 / 2,829 |

**On the map:** a "Bike collisions (2017–2021)" layer (off at the start) and, on each route button, the number of bike collisions within 25 m of the route and per km.

**Limit:** the data counts collisions, not risk. More collisions on a street can mean more people cycle there, not that it is more dangerous per trip. The years 2020 and 2021 are lower, probably partly because of COVID.

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 4.1a | Run the notebook's collision cells | It reports 3,687 collisions kept (917 / 771 / 709 / 588 / 702 by year), 96 dropped for location accuracy, and the checks pass: every point is a Point inside Montreal, every feature has year, severity and the cyclist counts, and the file is under 5 MB. | |
| 4.1b | Check `git status` after running the notebook | `data/raw/collisions_routieres.csv` does not appear (ignored); `data/bike_collisions.geojson` does. | |
| 4.2a | Turn on "Bike collisions (2017–2021)" in the layer box | Small dark grey dots appear; serious and fatal collisions are larger and darker. It is off when the map opens. | Passed|
| 4.2b | Click a collision | Popup: "Collision involving a bike", the year and date, the severity in English, the number of cyclists killed or injured, and the street (or "street not recorded"). |Passed |
| 4.3a | Plan Oratoire Saint-Joseph → Marché Jean-Talon | Each route button also shows "N bike collisions within 25 m (2017–2021)" and the number per km. | |
| 4.3b | Edge: plan a route where no collisions are recorded nearby (e.g. a short trip in a park) | "0 bike collisions within 25 m", no error. | Passed|
| 4.4 | Open the Data sources tab and the How to use tab | The collision data is credited (City of Montréal / SAAQ, CC BY 4.0, 2012–2021); the page says collisions are counts, not risk. |Passed |

## Phase 5: slope
Adds how steep each bike lane is, a "Steep sections" layer, and the climb on each planned route. Lanes under 50 m are not measured (bridges gave false slopes). Example: Oratoire → Jean-Talon, Route 1 climbs about 7 m, Route 2 about 84 m (over Mont-Royal).

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 5.1 | Run the notebook's slope cells | Checks pass; 6,938 lanes measured; files under 5 MB. |Passed |
| 5.2a | Click a hilly lane and a flat lane | Popups show the slope (e.g. "steep" / "gentle"). |Passed |
| 5.2b | Click a lane under 50 m | "Slope: too short to measure". | Passed|
| 5.2c | Turn on "Steep sections (over 6%)" | 77 lanes highlighted; off at the start. |Passed |
| 5.3a | Plan Oratoire Saint-Joseph → Marché Jean-Talon | Route 1 about 20 m of climbing, Route 2 about 95 m. |Passed. Later fixed small height errors adding up; now Route 1 ↑ 7 m, Route 2 ↑ 84 m. |
| 5.3b | Edge: plan a flat trip (e.g. Lachine Canal) | About 0 m of climbing, no error. | Marche Atwater to Joe Beef: Passed|
| 5.3c | Edge: block `elevation_grid.bin` and plan a route | Route still shows, without the climb, no error. | Passed|
| 5.4 | Open Data sources and How to use | NRCan is credited; bridges note shown. | |

## Phase 6: phone layout
Made the map usable on a phone (it was pushed off the screen) and removed the neighbourhood search, since testers preferred address search (Part 3). Later also removed the map page's info tabs: the landing page now has the guide and full data sources, and the AI disclosure is in this README (tests that mention the tabs describe them as they were).

![Before: the map on a phone](images/phase6-before-phone.png)

![After: the map on a phone](images/phase6-after-phone.png)

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 6.1 | Open the map on a computer and on a phone | No neighbourhood search box; no console errors; "Year-round routes only" still works. |Passed |
| 6.2 | Phone: look at the top of the map page, press "ⓘ Info" | Title and "← Home" on one line; Info opens a menu with About, How to use, Data sources and How AI was used. A computer still shows the four tabs. |Passed |
| 6.3 | Phone: open the map | The map fills the screen under the top bar; no scrolling needed to see the zoom and report buttons. | Passed|
| 6.4 | Phone: press "Plan a route", plan a trip | The form opens over the map; after planning, it shrinks to a short summary and the route is visible; tapping the summary opens it again. |Passed |
| 6.5 | Plan Oratoire Saint-Joseph → Marché Jean-Talon (phone and computer) | Each route is one short line (distance, time, climb, % separated); "Details" shows the rest. | Passed|
| 6.6 | Phone: look at the bottom of the map | "Report or suggest" is just its icon (still named for screen readers); the map credit is one line. | Passed|
| 6.7 | Phone: open the landing page | One column, readable, no sideways scrolling. | |

## Phase 7: more useful routes and collisions
Collisions were overwhelming (3,687 dots), so at city zoom they now show as 250 m hexagons shaded by count, and as dots when zoomed in. Route details mark which route is better on each line. BIXI stations show live, and planned routes show the nearest BIXI bike and dock.

### Tests (written before the code)
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 7.1 | Run the notebook's hexagon cells | 1,705 hexagons holding all 3,687 collisions; busiest has 27; file under 5 MB. | Passed|
| 7.2a | Turn on "Bike collisions" at city zoom | Shaded hexagons with a legend (1, 2–3, 4–6, 7–10, 11+); clicking one shows its count. | Passed|
| 7.2b | Zoom in to street level | The hexagons change to individual collision dots. | Passed|
| 7.3 | Plan Oratoire Saint-Joseph → Marché Jean-Talon, open both Details | The better route on each line is marked "(better)"; a tie is not marked. | Passed|
| 7.4 | Turn on "BIXI stations" | Stations appear; a popup shows bikes, e-bikes and free docks, and when it was updated. |Passed |
| 7.5 | Plan a route | Results show the nearest BIXI with a bike to A and with a free dock to B, with distances. | Passed|
| 7.6 | Edge: block the BIXI feed in DevTools, turn the layer on and plan a route | A short "BIXI is not available right now" message; the route still works; no errors. |Passed |

## Phase 8: focus on the route
The map opened with every lane on, which felt overwhelming, and once a route was planned the other layers competed with it. Now only separated lanes show at the start; while a route is shown the other layers fade, the collisions along it show as dots, and one button opens it in Google Maps for turn-by-turn directions.

### Tests
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 8.1 | Open the map | Only "Separated from cars" is ticked in the layer box. | Passed |
| 8.2 | Plan Atwater Market → 4500 rue Saint-Denis | The lanes fade; Route 2 is shown (its button is bold); teal dots show the 49 collisions along Route 2, with a line explaining them. | Passed |
| 8.3 | Click Route 1 | Route 1's button turns bold, the dots change to Route 1's 54 collisions, and the Google Maps button says Route 1. | Passed |
| 8.4 | Press "Navigate Route 2 in Google Maps" | Google Maps opens in a new tab, cycling, from A to B through 3 points on my route. | |
| 8.5 | Press Clear route | The lanes are back to full colour; the dots and buttons are gone; From and To are empty (since Phase 9). | Passed |

## Phase 9: my routes
Cyclists often ride the same few trips, so a planned route can now be saved under a name ("Home to school") and planned again with one tap. It is saved in the reader's own browser only (see [What my map remembers](#what-my-map-remembers)).

### Tests
| # | What I do | Expected | Result |
| --- | --- | --- | --- |
| 9.1 | Open the map with nothing saved | No "My routes" list shows. | Passed |
| 9.2 | Plan Atwater Market → 4500 rue Saint-Denis, press **☆ Save route**, type "Home to school" and press Enter | A name box opens (filled with "Atwater Market → 4500 rue Saint-Denis"); Enter saves without planning again; the button becomes **★ Saved** and "My routes (1)" shows "Home to school". Cancel saves nothing. | Passed |
| 9.3 | Reload the page, open My routes and tap the trip | It is still there; From and To fill in and both routes are planned again; the button shows ★ Saved. | Passed |
| 9.4 | Press **Remove route** next to the trip | The list disappears and the Save button can be used again. | Passed |
| 9.5 | Phone: save a route and open My routes | The list fits in the bottom sheet under Plan route. | Passed |
