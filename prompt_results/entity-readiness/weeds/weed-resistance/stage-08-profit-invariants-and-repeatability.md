# Stage 8 — Profit, invariants and repeatability

Scope: reconcile a fixed-seed year through tool costs and the yield/grade preserved, repeat a
second season to prove state persistence and `assertStateInvariants` holds, and report
technical support and economics separately.

## Fixed context recorded for any evidence

| Item | Value |
|---|---|
| Seed | `farmbench` |
| Ruleset | `realism_v1` |
| Opening scenario | Shipped catalog, `buildStartingState`, parcel `home_place_40`, field `F-001` (40 ac, soil class B) |
| Horizon | 365 days / 1,460 ticks, second-year rollover sighted |
| Runtime probe | **not run** (no operator authorization) |

## Evidence matrix

| Gate | Source symbol (file:line) | What current source does | Evidence class | Result |
|---|---|---|---|---|
| Pass cost charged once | `weedCompletionCharges` (`agronomy.ts:804`) + `ledgerRecordsWeedOrder` (`:772`) | An order with a ledger tag is skipped; one posting per order | source-verified | pass |
| Cost reconciles to ladder | `weedPassChargeCents` (`application-constraints.ts:1715`), `WEED_TOOL_ECONOMICS` (`:1619`) | `round(costCentsPerAcre * acres)` | source-verified | pass (mechanical); herbicide off (WR-11) |
| Ledger balanced | `settleAgronomyCharges` (`agronomy-charges.ts:26-103`) | debit `crop_protection` = credit `cash`; finance cash reduced by same total (`agronomy.ts:2429`) | source-verified | pass |
| Cost is economically material | `soilMemoryYieldFactor` (`yield.ts:384-390`), `fieldPestQuality` (`agronomy.ts:1085`) | weed term `1 - 0.15*seedbank`; per-tick seedbank penalty `0.2*seedbank` | source-verified | pass |
| Seeds/carryover priced in harvest | `crop-completion.ts:857` carryover planting fitness, `agronomy.ts:1869` soil-memory yield factor | Both reach settled quality | source-verified | pass |
| Invariants run every tick | `runTick` (`tick.ts:83`, `options.validate ?? true` → `assertStateInvariants`), hub entry `field chemical` (`invariants.ts:191`) | Bounds seedbank, carryover, derived resistance, stamp | source-verified | pass |
| Deterministic (repeatable) | no RNG in `advanceWeedSeedbank`, `decayHerbicideCarryover`, `fieldMoaResistanceDetail`, `weedToolDecision`, `weedPassChargeCents`; `scout_field` noise uses seeded `uniform` | Same seed → same weed state | source-verified | pass |
| Scheduler faults | order completion is local state mapping; settlement failure path is generic (`CROP_SETTLEMENT_FAILED`) | no weed-specific harness crash path found | source-verified | pass |
| Economics | see arithmetic below | source arithmetic only | source-verified | not runtime-probed |

## Source arithmetic (40-acre `F-001`, corn reference)

Derived only from published constants and the corn catalog row (220 bu/ac ceiling, 460 ¢/bu spot
reference), **not** a simulated result:

- Ladder pass cost at 40 ac: weeder `800*40 = 32,000 ¢`; hoe `1,400*40 = 56,000 ¢`; waterhemp
  herbicide profile `1,800*40 = 72,000 ¢` (plus product inventory value).
- `soilMemoryYieldFactor` weed term at seedbank 0.5 = `1 - 0.15*0.5 = 0.925` → 7.5% of a
  220 bu/ac × 460 ¢/bu = 101,200 ¢/ac gross ≈ `7,590 ¢/ac`, i.e. `303,600 ¢` across 40 ac.
  A single weeder pass (32,000 ¢) is ~9.5× cheaper than that soil-memory loss alone, before the
  per-tick `0.2*seedbank` quality penalty compounds.
- Break-even on the soil-memory term alone is a seedbank of `32,000 / (0.15 * 4,048,000) ≈ 0.053` for a weeder pass.

This suggests the ladder is economically live under the published constants, but it is
arithmetic, not a settlement result.

## End-to-end trace (settlement and durability)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tools | `start_work_order`, `activate_work_order`, `spray_field`, `manage_sprayer` (cleanout) | source-verified |
| Registration / availability | `TOOL_REGISTRY` (`registry.ts:882`) | source-verified |
| Handler | `activateOperationWorkOrder` → scheduler dispatch → `applyFieldOperationCompletion` (`crop-operations.ts:1715`) | source-verified |
| Engine mutation | seedbank/resistance/damage writes; `weedCompletionCharges` at the next agronomy tick | source-verified |
| Scheduler / Night | agronomy system each tick (`tick.ts:25-42`); `settleAgronomyCharges` runs in the same system | source-verified |
| Persisted state | fields + ledger postings (`orderIds` tag) + `finance.cashCents` + `workOrders` | source-verified |
| Invariants | `assertStateInvariants` runs inside `runTick` (default validate) | source-verified |
| Observation / alert | `weed:` alerts, `sprayResistance`, `carryover`, notices | source-verified |
| Ledger/NAV | single `crop_protection`/`cash` entry per completed pass; cash drives NAV | source-verified |

## Stage verdict

**Technical support: pass (source-verified).** Settlement is balanced, deduped by order tag,
invariants bound the state every tick and the mechanics are deterministic.
**Economics: not verified.** The source arithmetic favours the cheap mechanical rungs, but no
fixed-seed 365-day dispatcher run was authorized, so neither profitability nor a second-year
reconciliation is claimed. The herbicide rung's published price does not match the settled
profile cost (WR-11), so any economic comparison must prefer the profile cost.
