# Verification - perennial orchard / vineyard farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. No run executed; runtime **not re-probed**.

## Verified in source

| Check | Result |
| --- | --- |
| Eight block tools registered once | `src/farmbench/tools/registry/perennial-blocks.ts:137-613` |
| Profile bearing ages and costs | `src/farmbench/engine/perennial-blocks.ts:114-200` |
| Training factors | `perennial-blocks.ts:243-253` |
| Establishment capital, structure, NAV asset | `perennial-blocks.ts:399-510` |
| Duplicate establishment guards | `perennial-blocks.ts:413-435` |
| Occupancy guard scope (PB-02) | `perennial-blocks.ts:425-435` vs `animal-enterprises.ts:339-349` |
| Annual plant refusal on a block field | `src/farmbench/tools/registry/field-work.ts:308-320` |
| Wrap-aware prune window and annual stamps | `perennial-blocks.ts:355-396,513-564` |
| Thin window, bounds and stamp | `perennial-blocks.ts:567-610` |
| Crop-load yield effect (PB-01) | `perennial-blocks.ts:1014-1022,1488-1491` |
| Advisory yield record (F17-02) | `src/farmbench/tools/registry/perennial-blocks.ts:395-433` |
| Harvest juvenile/duplicate/lot gates | `perennial-blocks.ts:968-1008` |
| Harvest quantity, grade, value | `perennial-blocks.ts:1010-1086` |
| Sale price authority, lien, grade refusal, disposal | `perennial-blocks.ts:1135-1328` |
| Removal salvage, same-year charge, field release | `perennial-blocks.ts:1339-1467` |
| Horizon disclosure | `perennial-blocks.ts:111`; `observe-alerts.ts:1033-1064`; `tools/registry/perennial-blocks.ts:494-506,555-606` |
| Alerts reach observation | `observe-views.ts:4416-4417`; `observe.ts:3783` |
| Winter injury stamped on Night | `engine/agronomy.ts:1342` |
| NAV structure/inventory buckets | `src/farmbench/engine/scoring.ts:805-840,1085-1120` |
| Invariants for blocks | `src/farmbench/engine/state/invariants-extra.ts:505-530` |

## Not verified

- No dispatcher probe or 365-day run.
- No harvest, sale or removal was executed.
- Whether a strawberry strategy is profitable is unproven.
- The PB-02 consequences (what a block on a pasture/intercrop field would do) are inferred from the missing check, not observed.

## Environment limitations

- `lat` CLI not on `PATH`; docs read directly.
- Batch rules forbid the test suite and check chain.

## Evidence summary

Strongest: bearing-age arithmetic versus the horizon, and the caller-resistant
sale/exit accounting. Weakest: runtime behavior and the load-side thinning
mechanic.
