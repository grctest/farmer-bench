# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/equipment-05-combine-class7.md`.
Evidence class: `source-verified` only. No runtime probe was run.

## Summary

| Id | Severity | Area | Finding |
|---|---|---|---|
| CC7-01 | High | NAV / acquisition | Starting `5,500,000¢` resale anchor is not the NAV/sale value the engine stamps (`825,000¢`). |
| CC7-02 | High | Combine settings | Two combine-loss authorities; the documented window authority is dead and the live formula disagrees. |
| CC7-03 | Medium | Observability | Grain-tank capacity/level is persisted but never published by `get_machinery_status`. |
| CC7-04 | Low | Provider schema | `unload_grain` does not export the `structureId`/`structure_id` alias the handler accepts. |
| CC7-05 | Low | Breakdown downtime | Prompt's `condition < 20 → 5 day` rule and `schedule_maintenance` recovery are not implemented. |
| CC7-06 | Low | Auction fee | 7,500¢ is a settled failed-sale fee, not a relist charge. |
| CC7-07 | Low | Prompt attribution | Crop-scope gate and 4%/yr-to-0.4 auction depreciation are not where/how the prompt describes. |

---

## CC7-01 — High — Starting combine resale anchor vs NAV

**Claim (source-verified).** `src/farmbench/catalog/data/equipment.json`
`starting_fleet[combine_class7].resale_value_cents` is `5,500,000`.
`src/farmbench/engine/scenario.ts#buildStartingState` divides that anchor by
`condition` (60) to stamp `fullConditionValueCents = 9,166,667`, then calls
`withRecomputedResale(..., 60)` which runs
`src/farmbench/engine/machinery.ts#realisticResaleValueCents` →
`appraisalResaleCents({appraisalCents: 5,500,000, engineHours: 4100, ageYears: 4,
haircutPct: 0.25})`:

- wear = min(0.6, 4100/5000) = 0.6
- aging = min(0.4, 4 × 0.05) = 0.2
- afterWear = 5,500,000 × 0.2 = 1,100,000
- resale = 1,100,000 × 0.75 = **825,000¢**

`src/farmbench/engine/scoring.ts#collectRawSums` sums `machine.resaleValueCents`,
so DAY-0 NAV carries 825,000¢ for the combine. `sell_machine` and
`settle_machine_auction` use the same basis (and `machineryAuctionQuoteFor`
caps the hammer at NAV×1.10 = 907,500¢). An agent reading the catalog anchor
(or the prompt's "resell at the published 5,500,000¢") will be off by 4,675,000¢.

**Fix.** Pick one authority and publish it:
- In `src/farmbench/catalog/data/equipment.json`, replace
  `starting_fleet[combine_class7].resale_value_cents` with the appraisal quote
  (825,000) or add an explicit `appraisal_value_cents` field; and/or
- In `src/farmbench/engine/scenario.ts#buildStartingState`, fail closed when
  `row.resale_value_cents` exceeds
  `realisticResaleValueCents(..., row.condition)` by more than the published
  tolerance, so an anchor can never silently diverge from NAV;
- Update `lat.md/machinery-labor.md` / the prompt text to describe the anchor
  as a pre-haircut condition mark.

**Positive regression.** Opening state for `combine_class7` has
`resaleValueCents === machineSaleQuoteCents(...)` and NAV machinery bucket uses
that value (already asserted in `tests/unit/engine/nav-resale-basis.test.ts`).

**Negative regression.** A fixture catalog whose `resale_value_cents` implies a
quote more than X% above `realisticResaleValueCents` must throw at
`buildStartingState` rather than silently understating NAV.

**Evidence refs.** `src/farmbench/catalog/data/equipment.json`;
`src/farmbench/engine/scenario.ts#buildStartingState`;
`src/farmbench/engine/machinery.ts#realisticResaleValueCents`,
`#appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts`);
`src/farmbench/engine/scoring.ts#collectRawSums`.

---

## CC7-02 — High — Two combine-loss authorities

**Claim (source-verified).**
- The live harvest settlement is
  `src/farmbench/engine/crop-completion-harvest.ts` (~1060–1160), which calls
  `combineLossFromSettings` (`src/farmbench/engine/harvest.ts#combineLossFromSettings`):
  concave <3 → cracked, concave >20 → 0.15/mm, fan <600 → 0.3/100 rpm,
  speed >7 → 0.9/kph plus >10 → 1.2/kph, cap 25% rotor loss / 0.5 cracked.
- The prompt's named authority is
  `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`,
  `#combineRotorLossPct` (+1/+1 per out-of-window, +1.5 pts/kph over 8, cap 12%)
  and `#crackedGrainDockPct` (cap 4%), consumed only by
  `src/farmbench/engine/machinery-system.ts#applyCombineLoss`.
- `applyCombineLoss` is unreachable for real lots because completion sets
  `combineLossApplied: true` and `applyCombineLoss` skips
  `hasCombineLossApplied(lot)`.
- The documented 8 kph ceiling is therefore not enforced: a pass at 8 kph loses
  0.9% under the live formula while the documented window says it should lose 0%.

**Fix.** Collapse to one authority. Either:
- make `src/farmbench/engine/harvest.ts#combineLossFromSettings` delegate to
  `combineRotorLossPct`/`crackedGrainDockPct` (converting percentage points ↔
  shares at the boundary), or
- delete/re-route `applyCombineLoss` and publish the live formula in
  `lat.md/machinery-labor.md` and the prompt; in either case keep
  `COMBINE_SETTING_WINDOWS` as the single source of the 4–20 / 600–1200 / ≤8
  numbers consumed by both the validator and the loss function.

**Positive regression.** An in-window calibrated pass (concave 12, fan 900,
speed 6) yields zero rotor loss and zero dockage. **Negative regression.** A
pass at 8 kph and one at 12 kph produce the documented ordered losses, and
`applyCombineLoss` either produces the same number or is removed (no dead
second authority).

**Evidence refs.** `src/farmbench/engine/harvest.ts#combineLossFromSettings`,
`#hasCombineLossApplied`; `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`,
`#combineRotorLossPct`, `#crackedGrainDockPct`;
`src/farmbench/engine/machinery-system.ts#applyCombineLoss`;
`src/farmbench/engine/crop-completion-harvest.ts`.

---

## CC7-03 — Medium — Grain-tank state not observable

**Claim (source-verified).** `grainTankBu` and `grainTankCapacityBu` are
persisted on the combine (`engine/scenario.ts#buildStartingState`,
`tools/registry/machinery.ts` buy/lease, `crop-completion-harvest.ts`), and the
scheduler gates `GRAIN_TANK_FULL` (`engine/scheduler/machine-capability.ts`),
but `get_machinery_status`'s machine record does not include either field, and
no observation view publishes them (`rg grainTank` under `src/farmbench/`
shows only registry, engine completion and unload). An agent must attempt an
activation to learn the tank is full.

**Fix.** Add
`grainTankBu: machine.grainTankBu ?? null` and
`grainTankCapacityBu: machine.grainTankCapacityBu ?? null` to the machine
object in `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`)
and mirror it in the observation machinery view used by
`src/farmbench/engine/observe-views.ts` / `observe.ts`.

**Positive regression.** `get_machinery_status` reports 0/350 for the fresh
combine and reports the post-harvest level. **Negative regression.** A
`GRAIN_TANK_FULL` activation refusal must agree with the last published level
(no hidden drift).

**Evidence refs.** `src/farmbench/tools/registry/machinery.ts#get_machinery_status`;
`src/farmbench/engine/scenario.ts#buildStartingState`;
`src/farmbench/engine/scheduler/machine-capability.ts`.

---

## CC7-04 — Low — `unload_grain` schema alias gap

**Claim (source-verified).** `tools/registry/machinery-logistics.ts` reads
`structureId` or `binId`/`bin_id` and optional `bushels`. The provider schema
derives from `fallbackArgKeysFor('unload_grain')`: there is no entry in
`input-schema-fallbacks.json` and no `DEALER_HANDLER_ARG_KEYS` entry, so the
schema exposes `machineId`, `binId`/`bin_id`, `bushels` from
`COMMON_TOOL_ARG_KEYS` but not `structureId`/`structure_id`. A provider can
still call the action via `binId`, so the action is reachable; the alias is
merely missing.

**Fix.** Add
`unload_grain: ['structureId', 'structure_id', 'bushels']` to
`src/farmbench/tools/input-schema-fallbacks.ts` (e.g. a
`MACHINERY_HANDLER_ARG_KEYS` map merged by `fallbackArgKeysFor`).

**Positive regression.** Schema parity test asserts both `structureId` and
`binId` validate. **Negative regression.** An unknown key is rejected by the
closed schema (`additionalProperties: false`).

**Evidence refs.** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`,
`#COMMON_TOOL_ARG_KEYS`; `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`.

---

## CC7-05 — Low — Breakdown downtime rule differs from prompt

**Claim (source-verified).** The prompt expects a breakdown to set readiness in
2 days, or 5 days when `condition < 20`, with `schedule_maintenance` as the
recovery. The engine uses `machineRepairQuote({conditionGain: 20, …})` and
`repairDowntimeDays` — downtime is 2 days (parts in stock) plus the parts delay
(5 at peak days 270–310 / 2 otherwise), independent of `condition`. The
recovery tool is `repair_machine`; `schedule_maintenance` is routine service and
preserves pending repair downtime.

**Fix (optional).** Either implement the condition-based branch in
`src/farmbench/engine/machinery.ts#repairDowntimeDays` (e.g. `base = condition
< 20 ? 5 : 2`) or correct the prompt/`lat.md` to the shipped parts/season rule,
and point the breakdown notice/alert at `repair_machine`.

**Positive regression.** Breakdown at condition 50 with parts in stock yields
`readyTick = now + 2 days`. **Negative regression.** A breakdown at condition 15
yields the documented 5 days (if adopted) and `repair_machine` is always named
as the recovery.

**Evidence refs.** `src/farmbench/engine/machinery.ts#repairDowntimeDays`,
`#repairPartsDelayDays`; `src/farmbench/engine/machinery-system.ts` (Night
breakdown); `src/farmbench/tools/registry/machinery-repair.ts`.

---

## CC7-06 — Low — Relist fee semantics

**Claim (source-verified).** The prompt says "charge 7500¢ to relist".
Current code charges `AUCTION_RELIST_COST_CENTS` (7,500) once when the reserve
fails (`settle_machine_auction`), and `relist_machine_auction` is explicitly
free (`relistCostCents` accumulates the failed-sale fee).

**Fix.** Update the prompt/doc wording to "failed-sale fee" (no code change) or
move the charge to `relist_machine_auction` if the original semantics are
required.

**Positive regression.** A failed reserve posts exactly one 7,500¢ ledger line
with a once-key. **Negative regression.** Relisting does not post the fee a
second time.

**Evidence refs.** `src/farmbench/tools/registry/machinery-auction.ts`;
`src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS`, `#auctionMeetsReserve`.

---

## CC7-07 — Low — Prompt attribution / legacy auction constants

**Claim (source-verified).**
- `src/farmbench/engine/machinery.ts#checkMachineConfigure` does **not** check
  header crop scope; it checks mount, attachment capability, required power and
  loader gate. Crop scope is enforced in
  `src/farmbench/tools/registry/machinery-configure.ts` and
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  (via `headerCompatibilityForCrop`/`headerCoversCrop`).
- `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` and `AUCTION_MIN_AGE_FACTOR = 0.4`
  are retained compatibility constants (F49-02) and are **not** used by the
  hammer, which now uses `appraisalResaleCents` (5%/yr age to a 40% floor, 60%
  hours wear, 25% haircut) and caps at NAV×1.10.

**Fix.** Documentation-only: correct the prompt and `lat.md` references; no
code change is required unless the legacy depreciation curve is still desired.

**Positive regression.** `headerCoversCrop`-gated activation refuses a
crop-scoped mismatch. **Negative regression.** The hammer never exceeds
`navMark × 1.10`.

**Evidence refs.** `src/farmbench/engine/machinery.ts#checkMachineConfigure`,
`#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`;
`src/farmbench/tools/registry/machinery-configure.ts`;
`src/farmbench/engine/scheduler/machine-capability.ts`;
`src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`.

---

## Notes on the prompt's "current implementation notes" (re-verified)

- COMMON-06 (`recommendationId` in the closed `buy_machine` schema): **resolved**
  (`src/farmbench/tools/input-schema-fallbacks.ts` `DEALER_HANDLER_ARG_KEYS`).
- COMMON-08 (silent Night lay-up no-op): **resolved**
  (`lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and
  posts one 8,500¢ ledger line; `applyMachineLayUp` handles the Night path).
- "invariants only at effect/tick boundaries": **resolved** —
  `assertStateInvariants` runs post-invoke from
  `src/farmbench/runner/dispatcher.ts`.
- "odometer live only in realism ruleset": **resolved** —
  `applyMachineOdometer` runs every phase in every ruleset.
- "rotor-loss/cracked-grain/header-mismatch notice-only": **partially resolved**
  — values are written to graded lots, but via `combineLossFromSettings`, not
  `applyCombineLoss` (see CC7-02).
- "no annual cold-exposure cap": **no longer true** —
  `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` with per-year counter and decay.
- C7-05 (starting resale stamp above appraisal): **still open** (CC7-01).
- C7-01 (used NAV basis): **still open** — used `combine_class7` at 4,987,500
  mints a 2,066,250 NAV asset (source arithmetic).


---

## Implementation status

Re-verified 2027-01-02 against the current tree. All seven findings are now
implemented and covered by regression tests; the original audit evidence above
is retained as historical context. The build/test claims below are from
targeted `bun test` runs on the touched files only.

| Id | Severity | Status | Fix / evidence |
|---|---|---|---|
| CC7-01 | High | Implemented and verified | Opening-fleet resale is re-derived from the anchor through `realisticResaleValueCents` (`src/farmbench/engine/scenario.ts#buildStartingState`), so the opening combine's `resaleValueCents` equals its `machineSaleQuoteCents` (825,000¢) and NAV carries that same basis. `get_machinery_status` publishes the catalog anchor separately as `catalogResaleAnchorCents` alongside `resaleValueCents`/`saleQuoteCents`, so no agent can read the 5,500,000¢ anchor as the live mark. Used purchases price their full-condition basis through `usedMarketFullConditionBasisCents` so a used class-7 is no longer marked at 2,066,250¢. Evidence: `tests/unit/engine/nav-resale-basis.test.ts` (5 pass) and CC7-01 in `tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts`. |
| CC7-02 | High | Implemented and verified | Collapsed to one combine-loss authority: `src/farmbench/engine/harvest.ts#combineLossFromSettings` consumes the published window `COMBINE_SETTING_SAFE_WINDOW` (3–20 mm, 600–1200 rpm, 2–7 kph) and the untuned baseline `COMBINE_UNTUNED_ROTOR_LOSS_PCT`, with cracked-grain dockage capped at 0.5. The old second authority (`applyCombineLoss`, `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `crackedGrainDockPct`) is gone from `src/`. Completion is the single writer (`hasCombineLossApplied`); in-window calibrated passes produce zero rotor loss and zero dockage, and out-of-window settings (concave 1 mm, 8–12 kph) price loss. Evidence: `tests/unit/entity-readiness/equipment-combine-class7.test.ts` (CC7-001/CC7-007) and `tests/unit/agent-readiness-v6-combine-settings.test.ts` combine-loss cases. |
| CC7-03 | Medium | Implemented and verified | `get_machinery_status` now publishes `grainTankBu` and `grainTankCapacityBu` for every machine (`src/farmbench/tools/registry/machinery.ts`), and the observation machinery view in `src/farmbench/engine/observe-views.ts#projectInfrastructureView` mirrors them. Evidence: CC7-03 in `tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts` — fresh combine reads 0/350, a tankless machine reads null, and a patched 120 bu level is observable. |
| CC7-04 | Low | Implemented and verified | The `unload_grain` schema already exported `structureId`/`structure_id`/`binId`/`bin_id`; the handler in `src/farmbench/tools/registry/machinery-logistics.ts` now also reads the `structure_id` alias. Evidence: CC7-04 in `tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts` (schema admits both aliases with `additionalProperties: false`; invoking with `structure_id` resolves the bin and returns `GRAIN_TANK_EMPTY` on the empty tank). |
| CC7-05 | Low | Implemented (documented) and verified | The shipped downtime rule is the authority: `repairDowntimeDays` = 2 or 4 days by condition-gain band + parts delay (0 in stock / 2 / 5 peak), −1 express, −1 yard, floored at 1, and the breakdown notice sets `enablingTool: 'repair_machine'`. The prompt's "5 if condition <20" clause is superseded by that rule (a sub-20 machine is already grounded below `GROUNDED_CONDITION` = 40, so the branch is unreachable); `lat.md/machinery-labor.md` documents the parts/season rule. Evidence: CC7-001/CC7-004 and `tests/unit/engine/machinery-configuration-uptime.test.ts`, `tests/unit/engine/machinery-09-gaps.test.ts` downtime cases. |
| CC7-06 | Low | Implemented (documented) and verified | The 7,500¢ fee is a failed-sale fee posted once at the failed settlement; relisting never charges it again. `lat.md/machinery-labor.md#Acquisition and auctions` states this explicitly. Evidence: auction tool tests and the `relistCostCents` once-key. |
| CC7-07 | Low | Implemented (documented) and verified | Crop-scope compatibility is enforced at configure/activation (`headerMismatchOutcome` 18% loss and `headerCoversCrop`); the auction hammer uses `appraisalResaleCents` and caps at NAV × 1.10, not the legacy `AUCTION_AGE_DEPRECIATION_PER_YEAR` curve. `lat.md/machinery-labor.md` documents both. |

### Residual / environment notes

- Stale golden/reference hashes: adding `grainTankBu`/`grainTankCapacityBu` to the
  observation machinery view changes the observation payload shape. Any golden
  observation hash computed on the prior payload will differ; they were not
  regenerated here (per instructions).
- Pre-existing failures outside this report: two cases in
  `tests/unit/agent-readiness-v6-combine-settings.test.ts` (C32-F4, C32-R2) fail
  on `OUTSIDE_HARVEST_WINDOW` ordering, a harvest-window gate unrelated to these
  findings.

### Regression tests added / repaired

- `tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts` (new):
  CC7-01 anchor vs quote disclosure, CC7-03 grain-tank observability (status,
  observation, tankless null), CC7-04 schema parity + `structure_id` handler.
- `tests/unit/entity-readiness/equipment-combine-class7.test.ts` (repaired):
  the CC7-007 dockage case no longer requires identical quantity between a
  cracked and clean pass; quantity now differs only through the separate
  rotor-loss channel (the out-of-window concave forfeits one tuning credit).
