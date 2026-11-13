# Engine state: aggregate model, invariants, and NAV

`types.ts` is the compatibility hub: `FarmState = FarmCore & Partial<ExtendedFarmSystems>`.
Every symbol that used to live there now lives in the owned module below and
is re-exported, so importers keep working while ownership is explicit.

| Module                                                   | Owns                                                                                                                                                 |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| [types.ts](./types.ts)                                   | Hub: re-exports, `FarmCore`, `ExtendedFarmSystems`, `FarmState`. Add optional systems to `ExtendedFarmSystems`, never required fields to `FarmCore`. |
| [land-state.ts](./land-state.ts)                         | Tenure, land parcels, machinery shells.                                                                                                              |
| [field-state.ts](./field-state.ts)                       | Fields, management zones, prescriptions, scouting, crop quality, field history.                                                                      |
| [herd-state.ts](./herd-state.ts)                         | Herd shell; care detail lives in [herd-care-state.ts](./herd-care-state.ts).                                                                         |
| [finance-state.ts](./finance-state.ts)                   | Finance, term loans, mandatory payment failures, obligations.                                                                                        |
| [record-state.ts](./record-state.ts)                     | Evidence, programs, notices, scheduled items, events.                                                                                                |
| [manure-state.ts](./manure-state.ts)                     | Nutrient plans, fertilizer records, manure plans.                                                                                                    |
| [compliance-state.ts](./compliance-state.ts)             | Certifications, waste spills, compliance violations.                                                                                                 |
| [sensing-state.ts](./sensing-state.ts)                   | Harvest log, sensors, strip trials, marketing plans, forecasts.                                                                                      |
| [water-state.ts](./water-state.ts)                       | Water rights, wells, irrigation events.                                                                                                              |
| [land-auction-state.ts](./land-auction-state.ts)         | Land auctions and rent renegotiations.                                                                                                               |
| [community-state.ts](./community-state.ts)               | Neighbours and reputation graph (relationships are not assets).                                                                                      |
| [storage-state.ts](./storage-state.ts)                   | Inventory lots and structures.                                                                                                                       |
| [advanced-systems-state.ts](./advanced-systems-state.ts) | Extended-system records (run config, competitors, genetics, markets, ...).                                                                           |
| [foundation-seams.ts](./foundation-seams.ts)             | Foundation seam shapes shared across domains.                                                                                                        |
| [realism-contracts.ts](./realism-contracts.ts)           | Realism zone/cohort/individual contracts (frozen, RFC-only).                                                                                         |
| [invariants.ts](./invariants.ts) (+ `invariants-*.ts`)   | Per-domain validity gates run on every tick and snapshot read.                                                                                       |
| [nav.ts](./nav.ts)                                       | Operating-NAV helpers over the scoring breakdown.                                                                                                    |

Conventions (see CONTRIBUTING.md): no comment is ever deleted — enrich in
place with Purpose / Owner / Sync. New domain state goes in a new owned
module with a top-of-file doc block, plus a re-export line in `types.ts`.
