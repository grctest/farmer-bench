# Bundled Catalog Data

This folder contains the versioned JSON inputs loaded by `catalog/*.ts`. The data is part of the simulation ruleset: changing it changes the catalog bundle hash and can affect run comparability.

## Files and subfolders

| Entry                                         | Contents                                                             |
| --------------------------------------------- | -------------------------------------------------------------------- |
| [calendar.json](./calendar.json)              | Dated crop-year checkpoints and reference events.                    |
| [equipment.json](./equipment.json)            | Machine and implement definitions, capabilities, and starting fleet. |
| [grain-handling.json](./grain-handling.json)  | Crop handling limits and supplied drying/storage reference values.   |
| [parcels.json](./parcels.json)                | Parcel, soil-class, and land reference records.                      |
| [animals/](./animals/README.md)               | Livestock definitions.                                               |
| [apiary/](./apiary/README.md)                 | Colony and forage configuration.                                     |
| [certifications/](./certifications/README.md) | Certification programs, transition and premium terms.                |
| [crops/](./crops/README.md)                   | Individual crop profiles.                                            |
| [documents/](./documents/README.md)           | Farm document templates and source records.                          |
| [events/](./events/README.md)                 | Event definitions and parameters.                                    |
| [finance/](./finance/README.md)               | Financial products and terms.                                        |
| [labour/](./labour/README.md)                 | Workforce and labor-market configuration.                            |
| [markets/](./markets/README.md)               | Commodity prices and sale channels.                                  |
| [products/](./products/README.md)             | Product categories and inventory definitions.                        |
| [realism/](./realism/README.md)               | Provenance-tagged domain parameters and calibration inputs.          |

## Plan alignment

The file layout implements the data-driven catalog design in [Plan 17 §5](../../../../plans/17-implementation-spec.md). Crop, animal, tool, and simulation rules are constrained by [Plan 24 §§3–4 and 13](../../../../plans/24-canonical-spec.md). The broader realism and calibration evidence is tracked in Plans 15 and 19; values marked as estimates or unverified remain provisional.
