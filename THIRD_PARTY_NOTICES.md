# Third-party code, data and services

The root MIT license covers the original application code. It does not replace
the licenses or terms of third-party fonts, geographic datasets, imagery,
articles, packages or hosted services.

- **Now fonts:** SIL Open Font License 1.1. Attribution, license and provenance
  are included in [public/fonts](public/fonts/NOTICE.txt).
- **Country metadata:** the derivative database in `src/data/country-facts.json`
  is distributed under ODbL 1.0, with attribution and the complete license in
  [src/data](src/data/NOTICE.md).
- **Natural Earth:** public-domain boundaries and label/search points. See
  [data provenance](src/data/NOTICE.md) and [Earth assets](public/earth/NOTICE.md).
- **NASA Blue Marble:** source request and credit for the bundled Earth image
  are recorded in [public/earth/NOTICE.md](public/earth/NOTICE.md).
- **CesiumJS:** Apache-2.0; installed through npm. Its browser assets are copied
  from the package during installation, rather than committed to this repository.
  Keep the package's license notices and on-map credits.
- **Other npm packages:** retain their individual licenses; exact versions are
  recorded in `package-lock.json`.
- **Esri imagery, OpenStreetMap tiles, Open-Meteo, Wikipedia/Wikimedia and World
  Bank:** loaded from their respective services. Their attribution, usage limits
  and licensing remain applicable. Wikipedia/Wikimedia photographs can have
  different licenses; source links are exposed in the app.

See the [README source table](README.md#data-and-limits) and the in-app
**Data & attribution** dialog for service links. An open-source code license
does not grant unlimited access to hosted map or API services.
