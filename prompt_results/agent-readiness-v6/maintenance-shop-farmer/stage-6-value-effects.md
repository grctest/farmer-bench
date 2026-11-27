# Stage 6 — Value effects (maintenance-shop farmer)

**Stage verdict: Partially functional.** Value helpers are published and one (`withRecomputedResale`) has a live caller, but event damage bypasses it and scoring reads the stale basis; upkeep debt is hidden outside `realism_v1`.

**Recorded context (not probed):** seed `1` example, `standard` plus `realism_v1`, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `fullConditionValueCents`, `withRecomputedResale` | engine helpers | `src/farmbench/engine/machinery.ts:395,453` | `withRecomputedResale` recomputes resale when condition changes | live caller `src/farmbench/tools/registry/machinery-configure.ts:558` | condition/resale basis disclosed | source-verified |
| `dealerRepairQuoteCents`, `machineSaleQuoteCents` | engine helpers | `machinery.ts:875,1511` | catalog-derived quotes; caller prices ignored | sale/posting through engine | quote echoed | source-verified |
| `get_upkeep` | read | `src/farmbench/tools/registry/finance.ts:660` | debt ledger only when `rulesetId === 'realism_v1'` | — | standard ruleset hides debt | source-verified |
| event damage | engine path | `src/farmbench/engine/events.ts:507` | writes `condition: 0` without resale recompute | scoring reads raw `resaleValueCents` | — | source-verified |

## Complete trace

`withRecomputedResale(stamped, stamped.condition)` is called only in `machinery-configure.ts:558`, so a condition change made there keeps resale consistent. Event damage at `events.ts:507` writes `{...machine, condition: 0}` directly; resale remains at its pre-damage value and `scoreFarmRun`/NAV machinery buckets continue to read `machine.resaleValueCents`. A single damaged machine can therefore be counted at full NAV while being grounded — a localized money-misstatement, not a mint (MSH-12). `get_upkeep` reduces asset value from `resaleValueCents` (`:668`) and adds `debtByCategory`/`debtVsClean` only under `realism_v1` (`:683-687`), so a `standard` run cannot see deferred-upkeep debt (MSH-06). `repairQuoteCents` remains absent (MSH-13).

## Findings raised in this stage

- **MSH-12 (Medium):** event damage does not recompute resale; NAV keeps pre-damage value.
- **MSH-06 (Medium):** upkeep debt hidden in `standard` ruleset.
- **MSH-08 (Low):** `DEFAULT_SHOP_BAY_HOURS = 16` fixed, no upgrade tool (`shop.ts:35`).
