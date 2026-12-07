# Stage 1 — Identity, catalog and discovery

**Question:** Is `mulcher` exactly one entry with the published literals, both operations live, and are the three price figures consumed?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| One entry: 1,200,000¢ / 630,000¢ / 27,000¢, lead 0, 75 hp, 4.6 m, 8 ac/h, `mulch`+`terminate_cover` | `src/farmbench/catalog/data/equipment.json` id `mulcher` | source-verified | Pass |
| `mulch` and `terminate_cover` are distinct operations | `src/farmbench/catalog/equipment.ts:8` | source-verified | Pass |
| Catalog validates | `src/farmbench/catalog/equipment.ts:191` | source-verified | Pass |
| Price triplet read as price/residual/lease | `registry/machinery.ts:884`; lease `:1653` | source-verified | Pass |
| Neither operation is a `mow_forage` alias | `EQUIPMENT_OPERATIONS` distinct strings | source-verified | Pass |
| `terminate_cover` is not phase-locked to one phase | `terminate_crop` tool `src/farmbench/tools/registry/field-work.ts:558` | source-verified | Pass |

## Trace

`get_machinery_status` exposes the catalog row (`registry/machinery.ts:679`) → `buy_machine`/`lease_machine` consume the price figures → operations are booked by `start_work_order` (`registry/scheduler.ts:341`) and `terminate_crop` (`field-work.ts:558`).

## Specifics and gaps

- All three price figures are live inputs (purchase, realistic resale basis, lease).
- The prompt says `machineryToolEntries` publishes both operations; the actual operation tools are `start_work_order`/`terminate_crop` (Low prompt drift, MULCHER-04).
