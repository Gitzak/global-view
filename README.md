# Global View

[**View live demo**](https://global-view-ten.vercel.app/)

A Next.js 16.5.1 / React / TypeScript portfolio project with a real CesiumJS globe. Rotate, zoom from space to street scale, switch to 2D or street imagery, search countries/cities/places, inspect a clicked coordinate, and save places locally.

![Global View — interactive 3D Earth with place search, satellite imagery and glass panels](docs/images/global-view.png)

## Explorer controls

- Both side panels can be hidden and reopened without resetting the map or the selected place.
- The map extends behind translucent, blurred header and footer bars. On mobile, Explore/Saved opens a bottom sheet; selected-place information has compact and expanded states with its own scrolling.
- **Share view** copies a link containing camera position, zoom, orientation, 2D/3D, basemap, label visibility and the selected place. Invalid coordinates are rejected. If clipboard access is unavailable, the link remains selectable. Notes and saved collections are never included in the link.
- Search combines immediate local suggestions with a debounced external search. Use Up/Down, Enter and Escape; names with several locations retain their country/region context.
- Saved places support **Favorites**, **To visit**, filters and notes of up to 500 characters. Existing saved records are migrated in place and remain browser-local.

## Run

Requires Node.js 22.x and npm. Clone this repository and open its directory first.

```powershell
npm ci
npm run dev
```

Open http://localhost:3000. `postinstall` copies Cesium's engine, workers, assets and widgets into the ignored `public/cesium` directory. No API key is required for the default experience. Internet access and WebGL/hardware acceleration are required.

```powershell
npm run typecheck
npm run build
npm start
```

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for Vercel settings and automatic production
deployments from the `main` branch. No API key is needed for the default setup.

## License and contributions

Original application code is available under the [MIT license](LICENSE).
Fonts, geographic datasets and imagery retain their own licenses; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Issues and pull requests are welcome. Use `npm ci`, run `npm run typecheck` and
`npm run build`, and check affected desktop/mobile flows before submitting a PR.
Never commit `.env.local`, API tokens or generated Cesium/build files.

## Data and limits

| Source | Used for | Important limits |
| --- | --- | --- |
| [NASA GIBS Blue Marble](https://nasa-gibs.github.io/gibs-api-docs/) | Locally served 4K Earth overview, shaded relief and bathymetry | Historical composite, not live. Camera-relative display lighting adds depth; it does not represent the current day/night line. See `public/earth/NOTICE.md`. |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) | Detailed satellite imagery as you zoom toward a region | Publicly accessible endpoint; imagery is captured on different dates, not live. Resolution and currency vary. Retain on-map credits and review provider licensing before public/commercial launch. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Optional street basemap | © OpenStreetMap contributors, ODbL. [Tile usage policy](https://operations.osmfoundation.org/policies/tiles/); no bulk downloads or offline prefetch. |
| [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) | Local country search and country lookup from coordinates | Public domain, generalized 1:50m boundaries. Not survey precision; coastlines, small islands and disputed boundaries may differ from other basemaps. |
| [Open-Meteo](https://open-meteo.com/) | City search via GeoNames; modeled current temperature, humidity, wind, local timezone | CC BY 4.0. Free hosted API for noncommercial use within provider quotas. Shows provider local time, not a fabricated live measurement. |
| [Photon](https://github.com/komoot/photon) (optional) | Extra address/landmark searches and nearest addresses | Disabled until `PHOTON_BASE_URL` is configured. Public demo is only for occasional searches and was unreachable during local verification. No keystroke autocomplete, mass scraping or bulk geocoding. Use your own instance for public traffic. |
| [Wikipedia](https://en.wikipedia.org/) | Nearest geotagged article within 10 km and summary | CC BY-SA; images have individual licenses via their article. A nearby article is not necessarily about the exact clicked location. |
| [mledoze/countries](https://github.com/mledoze/countries) | Capital, region, languages, currency codes, area, flags | Local metadata snapshot retrieved December 9, 2026, ODbL 1.0. See `src/data/NOTICE.md` and the included license. |
| [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) | Latest available total population | Observation year displayed explicitly; country-level total, not the clicked city's population. API cached for 24 hours. |

Place/search provider calls use 2.2–3 second deadlines and run concurrently. Wikipedia text, image and article URL are gathered in one call. The client loads `/api/place?part=core` (country facts and weather) and `part=extra` (story/population/optional address) independently so a slow service does not hold back the other section. The default endpoint without `part` still returns all available information. Individual failures preserve successful sections and exact coordinates; public services have no uptime guarantee.

Autocomplete waits 350 ms before an external request, cancels obsolete browser requests and suppresses stale results; local country/major-city suggestions appear without that wait. Exact country names/codes and common aliases can resolve locally. Rapid map clicks are coalesced over 160 ms, while the highlighted point changes immediately. Repeated selections use bounded browser caches (weather/core 5 minutes, extra 1 hour; short cache for partial results). Server provider requests share a bounded 256-entry cache and in-flight deduplication; Next.js fetch caching also retains search/geographic data for 1 hour, weather for 15 minutes, population/photo metadata for 24 hours. In-process deduplication is per server process, not a distributed rate limiter. Photo lookups keep separate 4–6 second deadlines and do not block place details.

Default search supports countries and cities; configure a self-hosted Photon instance to extend it to streets, addresses and landmarks. The local search index is derived from Natural Earth and is not a complete offline gazetteer.

The free starting experience uses a WGS84 ellipsoid and satellite textures. It does **not** include photorealistic buildings, live satellite video, or Google Earth proprietary data. Map borders reflect each provider's dataset and may differ between layers. Search and reference data are not guaranteed complete or instantly updated.

The Earth overview cross-fades to detailed satellite imagery between 5,000 km and 1,500 km camera altitude. Raster reference labels have been replaced with camera-facing Now text: countries appear below 12,000 km, selected major cities below 2,500 km, with overlap suppression. The selected search result gets a label at closer scales. Street mode uses OpenStreetMap's own cartography. Place-name coverage is intentionally selective and is not a full address database.

Featured and saved places use Wikipedia/Wikimedia photographs. Rabat uses Hassan Tower; other places use a geographically checked article image or a nearby geotagged article with a photo. Missing or broken photos fall back to an Esri satellite tile containing the selected coordinates (Web Mercator, zoom 12; polar latitudes are clamped to the provider's limit). No unrelated stock photos are substituted. The small information link on each thumbnail opens the original image source; the tooltip includes the photographer and license when available. Photo metadata is fetched lazily through `/api/photo` and cached; existing saved places need no migration, and saved coordinates are preserved.

## Optional real terrain

Copy `.env.example` to `.env.local` and provide `NEXT_PUBLIC_CESIUM_ION_TOKEN` from [Cesium ion](https://ion.cesium.com/). This enables Cesium World Terrain. Review the plan's current limits and restrict the browser-visible token by origin. Default behavior needs no account or payment card. Google photorealistic 3D tiles can be a later feature, with separate credentials, billing and terms.

## Architecture

- `src/components/Globe.tsx`: client-only Cesium viewer, picking, controls, imagery, optional terrain; browser assets served locally.
- `src/components/Explorer.tsx`: responsive UI, explicit search, progressive place details, bookmarks in localStorage, source information.
- `src/components/PlaceSearch.tsx`, `SavedPlaces.tsx`, `ShareView.tsx`: autocomplete, saved collections/notes and share-link interaction.
- `src/hooks/usePlaceDetails.ts`: selection cancellation, request coalescing, progressive sections and browser caching.
- `src/lib/shared-view.ts`, `saved.ts`, `search.ts`: validated view URLs, legacy saved-record normalization and local search ranking.
- `src/app/api/search/route.ts`: validates search input, combines local countries with GeoNames city results and optional Photon addresses.
- `src/app/api/place/route.ts`: validates coordinates and gathers independent provider results with partial failure handling.
- `src/lib/providers.ts`: fixed upstreams, timeouts and cache intervals. No credentials in source.
- `src/data/countries.json`: geometry and label coordinates derived from [Natural Earth admin-0 1:50m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson), public domain. Used server-side only; no old population estimates are used from this dataset.

For a public launch, use your own service if enabling Photon, add a shared request budget/rate limiter to server routes, check imagery terms and data quotas, and add deployment monitoring. The current project is intended for local portfolio exploration. Nothing is deployed automatically.

REST Countries v3.1 was checked during development and found deprecated. This app uses open country metadata and the World Bank API instead, with no REST Countries dependency or signup requirement.

## Verification

Browser checks cover desktop collapse/reopen, mobile map bounds and sheets, keyboard search, bookmark migration, note/category persistence and filters, and 3D plus 2D/layer/label share-link roundtrips. Request checks cover one debounced search for rapid typing, coalesced clicks, repeat-selection cache hits and stale-response suppression. Delayed live API responses and injected HTTP failures were used to verify race and partial-outage behavior; they do not assert third-party uptime or a guaranteed cold-request latency. Local fixtures were used only for legacy-bookmark migration in an isolated QA browser.
