# Catalog Runtime

This folder converts bundled JSON reference data into validated, typed catalogs consumed by the engine. TypeBox schemas are checked at runtime with Ajv; loaders perform local and cross-catalog checks, and the bundle loader computes a content hash for run identity.

## Source files

| File                                           | Purpose                                                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [animals.ts](./animals.ts)                     | Loads and validates livestock animal definitions.                                           |
| [apiary.ts](./apiary.ts)                       | Loads colony, forage, and apiary rules.                                                     |
| [calendar.ts](./calendar.ts)                   | Defines dated checkpoint schemas and validates crop-year coordinates.                       |
| [certifications.ts](./certifications.ts)       | Loads and validates certification programs, transition and premiums.                        |
| [chains.ts](./chains.ts)                       | Loads and validates the lifecycle-chain data file used by CI and tools.                     |
| [climate.ts](./climate.ts)                     | Loads and validates climate regimes and year bounds.                                        |
| [community.ts](./community.ts)                 | Loads and validates neighbours and community organisations.                                 |
| [competitors.ts](./competitors.ts)             | Loads and validates the competitor catalog.                                                 |
| [crops.ts](./crops.ts)                         | Loads per-crop definitions and validates planting and harvest windows.                      |
| [documents.ts](./documents.ts)                 | Loads document templates used by farm records and compliance.                               |
| [economics.ts](./economics.ts)                 | Derives crop revenue indicators and flags weak provenance.                                  |
| [ecosystem-markets.ts](./ecosystem-markets.ts) | Loads and validates ecosystem-market program catalog.                                       |
| [equipment.ts](./equipment.ts)                 | Validates machine and implement records and operation compatibility.                        |
| [events.ts](./events.ts)                       | Loads event definitions used by the event system.                                           |
| [finance.ts](./finance.ts)                     | Loads financial products and associated decision parameters.                                |
| [genetics.ts](./genetics.ts)                   | Loads and validates genetics reference animals and EPD ranges.                              |
| [grain-handling.ts](./grain-handling.ts)       | Validates crop-specific moisture, drying, grading, and storage profiles.                    |
| [human-baselines.ts](./human-baselines.ts)     | Loads and validates human-baseline cohort definitions.                                      |
| [labour.ts](./labour.ts)                       | Loads workforce and labor-market rules.                                                     |
| [land-auctions.ts](./land-auctions.ts)         | Loads and validates land-auction and rent-renewal lots.                                     |
| [loader.ts](./loader.ts)                       | Loads all catalogs, checks references, and produces the hashed bundle.                      |
| [management-zones.ts](./management-zones.ts)   | Loads and validates management-zone templates.                                              |
| [markets.ts](./markets.ts)                     | Validates crop pricing, market channels, and delivery constraints.                          |
| [negotiation.ts](./negotiation.ts)             | Loads and validates negotiation counterpart profiles.                                       |
| [options.ts](./options.ts)                     | Loads and validates options contracts and strike ranges.                                    |
| [parcels.ts](./parcels.ts)                     | Defines and validates parcel and soil-class data.                                           |
| [products.ts](./products.ts)                   | Defines input/output product schemas and loads product catalogs.                            |
| [provisional.ts](./provisional.ts)             | Inventories provisional estimates with owner and issue per number.                          |
| [realism.ts](./realism.ts)                     | Loads provenance-tagged realism parameter catalogs.                                         |
| [run-modes.ts](./run-modes.ts)                 | Loads and validates difficulty tiers and observability levels.                              |
| [schemas.ts](./schemas.ts)                     | Central runtime schemas and TypeScript types shared by catalog modules.                     |
| [seed-populations.ts](./seed-populations.ts)   | Converts catalog seeding rates to seeds per acre and checks population sanity.              |
| [sensors.ts](./sensors.ts)                     | Loads and validates purchasable sensor, station, and monitor definitions.                   |
| [source-register.ts](./source-register.ts)     | Registers one row per sourced constant with provenance and tolerance.                       |
| [supply-shocks.ts](./supply-shocks.ts)         | Loads and validates supply-shock definitions.                                               |
| [varieties.ts](./varieties.ts)                 | Loads and validates crop variety definitions, strip-trial selection, and seed-cost helpers. |
| [water.ts](./water.ts)                         | Loads and validates water-right, well-capacity, and irrigation-energy sources.              |
| [data/](./data/README.md)                      | Bundled versioned JSON used to configure the runtime.                                       |

## Plan alignment and progress

This implements the catalog and ruleset layer in [Plan 17 §5](../../../plans/17-implementation-spec.md), primarily milestone M2 in [Plan 18](../../../plans/18-programming-todo-plan.md). Catalog identities and registries are governed by [Plan 24 §3](../../../plans/24-canonical-spec.md). Catalog validation is executable; the specific values retain their documented provenance and provisional status rather than implying completed real-world calibration.
