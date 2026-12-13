# Stage 12 — Failure modes and recovery

**Result: Partially functional.** Most guards are specific and non-destructive, but the disposal path strands state (FC-C2) and asset failure does not raise spoilage (FC-H1).

## Evidence matrix

| Forced failure | Result | Recovery | Source | Evidence |
| --- | --- | --- | --- | --- |
| Insufficient cash (build) | `INSUFFICIENT_CASH` naming `borrow_operating_line`, no posting | borrow | `src/farmbench/tools/registry/structures.ts:391-400` | source-verified |
| Duplicate build | `DUPLICATE_STRUCTURE`, unchanged | none needed | `src/farmbench/tools/registry/structures.ts:383-390` | source-verified |
| Over-capacity entry | `COOLER_FULL` with capacity numbers, lot untouched | sell first | `src/farmbench/engine/infrastructure-assets.ts:519-539` | source-verified |
| Non-serviceable cooler | `COOLING_REQUIRED` naming build/repair | `repair_infrastructure_asset`/`repair_structure` | `src/farmbench/engine/infrastructure-assets.ts:435-481` | source-verified |
| Warm hold | `no_cooler` decay mode at 24 °C / 55% RH | repair | `src/farmbench/engine/flower-quality.ts:145-176` | source-verified |
| Failed asset at condition >20 | decays at the healthy rate (FC-H1) | none until condition ≤20 | `src/farmbench/engine/infrastructure-assets.ts:1192-1196` | source-verified |
| Power/weather damage | storm cap 40, flood cap 15 (+10), per-event stamps (H-02 for repeats) | protect/repair | `src/farmbench/engine/infrastructure-assets.ts:1308-1448`, `:1752-1960` | source-verified |
| Out-of-window repair | no repair window: repair is available any interactive phase | n/a | `src/farmbench/tools/registry/infrastructure.ts:271-386` | source-verified |
| Rejected cull sale | `UNACCEPTED_GRADE` at the florist channel; the cull channel accepts | route to cull | `src/farmbench/tools/registry/market-channels.ts:750-785` | source-verified |
| Structure disposed | asset stranded, NAV retained, rebuild crashes (FC-C2) | none | `src/farmbench/tools/registry/structures.ts:313-337` | source-verified |
| Rejected repair | `NO_REPAIR_NEEDED`/`INSUFFICIENT_CASH` return the original state; no condition or cash minted | none/borrow | `src/farmbench/tools/registry/infrastructure.ts:350-366` | source-verified |
| Harvest without cooler | order re-queued, stand intact, notice with enabling tool | build/repair | `src/farmbench/engine/crop-completion.ts:1442-1478` | source-verified |

## Assessment

No guard half-applies cooling or discards bunches. The two defects are retention/valuation (FC-C2) and decay acceleration (FC-H1); the storm repeat (H-02) and overdue clock (H-01) also apply.
