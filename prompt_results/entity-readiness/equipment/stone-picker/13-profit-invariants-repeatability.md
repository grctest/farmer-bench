# 13 — Profit, invariants and repeatability

Stage verdict: **Not verifiable at runtime** — the loop is source-supported, but
no fixed-seed 365-day run was executed. Economic viability is **not
established**.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Fixed-seed 365-day probe | **not executed** (no operator authorization) | — | runtime-probed: none |
| Declared persona parameters | seed `farmbench`, ruleset `realism_v1`, default opening scenario, horizon 365 | `scenario.ts` (`OPENING_SEED`), `advanced-systems-state.ts` (`RulesetId`) | source-verified |
| Second-season persistence | `stoneLoad`, machine condition, engineHours, service clock, lay-up stamps are all persisted on `field`/`machine` and carried on tick; no in-memory-only store for these seams | `state/field-state.ts`, `state/land-state.ts`; `machinery-system.ts` | source-verified |
| Invariants across failure | `assertStateInvariants` runs after every tool invoke and at tick end; `assertSummaryInvariants` every tick | `runner/dispatcher.ts`; `engine/tick.ts#runTick`; `engine/state/invariants.ts` | source-verified |
| `stoneLoad` invariant | integer 0..3 | `invariants-foundation.ts` | source-verified |
| No cash mint on failure | all refusal paths return the input state unchanged; ledger posts are once-keyed | handlers; `ledger.ts` | source-verified |
| Second cycle / repeatability | seed/order/effect paths are deterministic and keyed; order coverage/zone commits are idempotent | `scheduler/zone-commit.ts`; `work-orders.ts` | source-verified |

## Source-derived arithmetic (NOT a runtime profit claim)

- Nameplate **3 ac/h** comes from `acres_per_hour: 3`. A 40-ac field needs
  ≈ 13.3 h under the picker (before condition/slip).
- At the 75 hp tractor's 7 L/h fuel rate: ≈ 2.33 L/ac → ≈ 315 ¢/ac at the
  120 ¢/L base + 15 ¢/L delivery (no bulk tier at that draw), more in mud/cold.
- Wear cash in `postWorkOrderCosts` is `hours × 100 ¢` at terrain multiplier 1
  → ≈ 33 ¢/ac for the picker line, plus condition loss handled by
  `applyMachineWear`.
- A 1,500,000 ¢ purchase therefore needs on the order of several thousand acres
  of actual stone picking to pay back before resale, and a 787,500 ¢ used unit
  needs roughly half that. This is arithmetic from published constants, not a
  measured season result, and it ignores the crop-value gain from reduced
  stone dockage/bruise.

## Why runtime is not claimed

- The prompt forbids running `bun test`, the full check chain, or a live model
  provider, and allows a minimal fixed-seed dispatcher probe only with explicit
  operator authorization. No such authorization was given.
- Therefore the second-season persistence, guard recovery under a real seed,
  and profit are "source-consistent but not re-probed". The audit does not infer
  stone-picker profitability from the reference script or from one seed.

## Repeatability checks to run with authorization

1. Create a 365-day run with seed `farmbench`, ruleset `realism_v1`.
2. Buy (or lease) the stone picker, buy/fuel a 75 hp tractor, attach the picker,
   create `stone_pick` orders on fields above ceiling, activate, advance to
   harvest, verify `stoneLoad` decrement and settled lot quantity/grade.
3. Confirm a second season retains condition, teardown/service clock, and stone
   memory; force each stage-12 guard and assert invariants after each rejection.
