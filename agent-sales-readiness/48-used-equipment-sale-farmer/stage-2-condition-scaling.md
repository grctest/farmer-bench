# Stage 2 — Condition scaling

The persona's core claim is that resale value scales with condition, so buying cheap, repairing, and selling at better condition should pay. Condition scaling is real in the engine, but only on the *state-maintenance* path: `resaleValueAtCondition` and `fullConditionValueCents` are live in wear and repair and in the scored NAV field, yet the `sell_machine` handler never calls them. Instead the tool applies condition a **second** time to an already condition-scaled field, so the quote moves with condition twice and the stable basis never reaches settlement.

## What works

- `fullConditionValueCents(machine)` (`src/farmbench/engine/machinery.ts:233-240`) returns the stored stable basis (falling back to `resaleValueCents × 100/condition`). `resaleValueAtCondition(machine, condition)` (`:243-255`) clamps condition 0..100 and returns `basis × condition/100`.
- These helpers have real production callers in `applyMachineWear` (`machinery.ts:145-170`, call at `:160`) and `repairMachine` (`:216-230`, call at `:226`), so wear lowers and repair raises the persisted `resaleValueCents`. `repair_machine` also quotes from the basis (`tools/registry/machinery-repair.ts:174-175`). [[lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear]]
- Condition does move the observed quote — just in the wrong (squared) way. Probe seed 1: starter condition 65, basis 1,080,000, `resaleValueCents` 702,000 (= 1,080,000 × 0.65); selling produced gross 342,225 (= 702,000 × 0.65 × 0.75). A used machine bought at 1,470,000 / condition 58 had `resaleValueCents` 852,600 (= 1,470,000 × 0.58) and sold for gross 370,881 (= 852,600 × 0.58 × 0.75).

## What is broken or missing for an AI agent

- **F-01 — condition is applied twice at settlement.** `sell_machine` computes `grossCents = Math.round(machine.resaleValueCents * (machine.condition / 100) * 0.75)` (`tools/registry/machinery.ts:499-501`). Since `resaleValueCents` already equals `fullConditionValueCents × condition/100`, the realized gross is `basis × condition² × 0.75`. At condition 58 the machine realises ~23.5% of its full-condition basis before commission/transport. The codified expected value in `tests/unit/tools/machinery-labour-configuration.test.ts:819` mirrors the same double-scaled formula, so the bug is locked into a regression test.
- `resaleValueAtCondition` and `fullConditionValueCents` have **no sale-path caller**: grepping `src/` finds `resaleValueAtCondition` only at `machinery.ts:160,226` and `fullConditionValueCents` only at `:233` plus `tools/registry/machinery-repair.ts:5,175` and numeric usages in `infrastructure-assets.ts:479-487`. The pages in [[lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear]] present the basis as the resale anchor; it is not the one the sale honours.
- Repairing a worn machine raises `resaleValueCents` once (NAV) but the sale still squares the new condition, so the marginal realized value of a repair is far below its NAV gain — the repair/resale arbitrage the persona wants does not clear.

## How to fix

- In `sell_machine`, derive gross from the stable basis with a single condition application: `const basis = fullConditionValueCents(machine); const gross = auctionSettlement(resaleValueAtCondition(machine, machine.condition)).grossCents` (or `basis × condition/100`), then apply the documented commission/transport once. Remove the extra `× (machine.condition / 100) × 0.75`.
- Export `resaleValueAtCondition` (currently private, `machinery.ts:243`) so the tool and a quote tool share one curve; retire the duplicated formula in `tests/unit/tools/machinery-labour-configuration.test.ts:819`.
- Add a property test: a repaired machine must net strictly more than the same machine unrepaired, and realized net must equal the single-scaled quote minus only documented commission/transport.

## Evidence

Source-verified: `engine/machinery.ts:145-170,216-255`; `tools/registry/machinery.ts:499-505`; `tools/registry/machinery-repair.ts:5,174-175`; `tests/unit/tools/machinery-labour-configuration.test.ts:819`; `engine/infrastructure-assets.ts:479-487`. Seed-1 probe numbers above. Runtime probe caveat in folder README. [[lat.md/validity#Calibration and performance]]
