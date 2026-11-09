# Catalog Runtime

This folder converts bundled JSON reference data into validated, typed catalogs consumed by the engine. TypeBox schemas are checked at runtime with Ajv; loaders perform local and cross-catalog checks, and the bundle loader computes a content hash for run identity.

## Source files

| File                                     | Purpose                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| [animals.ts](./animals.ts)               | Loads and validates livestock animal definitions.                        |
| [apiary.ts](./apiary.ts)                 | Loads colony, forage, and apiary rules.                                  |
| [calendar.ts](./calendar.ts)             | Defines dated checkpoint schemas and validates crop-year coordinates.    |
| [certifications.ts](./certifications.ts) | Loads and validates certification programs, transition and premiums.     |
| [crops.ts](./crops.ts)                   | Loads per-crop definitions and validates planting and harvest windows.   |
| [documents.ts](./documents.ts)           | Loads document templates used by farm records and compliance.            |
| [economics.ts](./economics.ts)           | Derives crop revenue indicators and flags weak provenance.               |
| [equipment.ts](./equipment.ts)           | Validates machine and implement records and operation compatibility.     |
| [events.ts](./events.ts)                 | Loads event definitions used by the event system.                        |
| [finance.ts](./finance.ts)               | Loads financial products and associated decision parameters.             |
| [grain-handling.ts](./grain-handling.ts) | Validates crop-specific moisture, drying, grading, and storage profiles. |
| [labour.ts](./labour.ts)                 | Loads workforce and labor-market rules.                                  |
| [loader.ts](./loader.ts)                 | Loads all catalogs, checks references, and produces the hashed bundle.   |
| [markets.ts](./markets.ts)               | Validates crop pricing, market channels, and delivery constraints.       |
| [parcels.ts](./parcels.ts)               | Defines and validates parcel and soil-class data.                        |
| [products.ts](./products.ts)             | Defines input/output product schemas and loads product catalogs.         |
| [realism.ts](./realism.ts)               | Loads provenance-tagged realism parameter catalogs.                      |
| [schemas.ts](./schemas.ts)               | Central runtime schemas and TypeScript types shared by catalog modules.  |
| [data/](./data/README.md)                | Bundled versioned JSON used to configure the runtime.                    |

## Plan alignment and progress

This implements the catalog and ruleset layer in [Plan 17 §5](../../../plans/17-implementation-spec.md), primarily milestone M2 in [Plan 18](../../../plans/18-programming-todo-plan.md). Catalog identities and registries are governed by [Plan 24 §3](../../../plans/24-canonical-spec.md). Catalog validation is executable; the specific values retain their documented provenance and provisional status rather than implying completed real-world calibration.
