# Earth overview and labels

`blue-marble.jpg` is the unmodified 4096 × 2048 JPEG response of NASA GIBS WMS, layer `BlueMarble_ShadedRelief_Bathymetry`, EPSG:4326, global bounding box (-180,-90,180,90), downloaded December 9, 2026.

Source request: https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?service=WMS&version=1.1.1&request=GetMap&layers=BlueMarble_ShadedRelief_Bathymetry&styles=&srs=EPSG:4326&bbox=-180,-90,180,90&width=4096&height=2048&format=image/jpeg

Credit: NASA / MODIS / NASA Earth Observatory, with imagery provided by NASA Global Imagery Browse Services (GIBS), part of ESDIS. This is a historical Blue Marble composite with shaded topography and bathymetry, not a current satellite acquisition, a live feed, or an elevation mesh. https://nasa-gibs.github.io/gibs-api-docs/ https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/

`labels.json` contains only display names and label coordinates from Natural Earth country data (1:50m) and populated places (1:110m). City population values are historical sorting weights only and are never shown as current city populations. Sources are public domain: https://www.naturalearthdata.com/about/terms-of-use/ and https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_populated_places_simple.geojson

Labels cover countries and a selection of major cities. The selected search result also receives its own label. Labels are placed in screen space with collision suppression, rather than baked into imagery. Names and boundaries reflect the source datasets.

Camera-relative display lighting is used for depth; the globe does not depict the current day/night terminator. At regional scales, the overview cross-fades to Esri World Imagery with its own capture dates and credits.
