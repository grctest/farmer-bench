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
| [chains/](./chains/)                          | Lifecycle-chain duties and audit reference data.                     |
| [climate/](./climate/)                        | Climate regimes.                                                     |
| [community/](./community/)                    | Neighbours and community organisations.                              |
| [competitors/](./competitors/)                | Competitor farm definitions.                                         |
| [crops/](./crops/README.md)                   | Individual crop profiles.                                            |
| [documents/](./documents/README.md)           | Farm document templates and source records.                          |
| [ecosystem-markets/](./ecosystem-markets/)    | Ecosystem-market programs.                                           |
| [events/](./events/README.md)                 | Event definitions and parameters.                                    |
| [finance/](./finance/README.md)               | Financial products and terms.                                        |
| [genetics/](./genetics/)                      | Genetics reference animals.                                          |
| [human-baselines/](./human-baselines/)        | Human-baseline cohorts.                                              |
| [labour/](./labour/README.md)                 | Workforce and labor-market configuration.                            |
| [land-auctions/](./land-auctions/)            | Land auctions and rent-renewal lots.                                 |
| [management-zones/](./management-zones/)      | Management-zone templates.                                           |
| [markets/](./markets/README.md)               | Commodity prices and sale channels.                                  |
| [negotiation/](./negotiation/)                | Negotiation counterpart profiles.                                    |
| [options/](./options/)                        | Options contracts.                                                   |
| [products/](./products/README.md)             | Product categories and inventory definitions.                        |
| [realism/](./realism/README.md)               | Provenance-tagged domain parameters and calibration inputs.          |
| [run-modes/](./run-modes/)                    | Difficulty tiers and observability levels.                           |
| [sensors/](./sensors/)                        | Purchasable sensors, stations, and monitors.                         |
| [supply-shocks/](./supply-shocks/)            | Supply-shock definitions.                                            |
| [varieties/](./varieties/)                    | Crop variety definitions.                                            |
| [water/](./water/)                            | Water rights, well capacity, and irrigation energy.                  |

## Plan alignment

The file layout implements the data-driven catalog design in [Plan 17 §5](../../../../plans/17-implementation-spec.md). Crop, animal, tool, and simulation rules are constrained by [Plan 24 §§3–4 and 13](../../../../plans/24-canonical-spec.md). The broader realism and calibration evidence is tracked in Plans 15 and 19; values marked as estimates or unverified remain provisional.
