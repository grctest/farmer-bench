# Findings and fixes — `baler_hay_equipment`

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All findings below are **source-verified** (current source, no runtime probe).

| ID | Severity | Status | Title |
|---|---|---|---|
| BH-USED-NAV | Medium | Open (re-verified) | Used purchase mints NAV ~59% below cash paid |
| BH-NEW-NAV-JUMP | Medium | Open | New purchase mints unhaircut NAV, then drops ~25% on the first conditioned write |
| BH-DEAD-CAL-BRANCH | Medium | Open (re-verified) | Parallel baler-calibration branch targets a non-existent `L-<order.id>` forage lot |
| BH-BALE-SETTINGS | Medium | Open | No persisted bale density/size setting; "pickup/density" is a boolean due-date with a fixed 6% dock |

Critical: 0 · High: 0 · Medium: 4 · Low: 0.

---

## BH-USED-NAV — Used purchase mints NAV ~59% below cash paid

**Severity:** Medium · **Status:** Open (re-verified this pass)

**Claim.** `buy_machine` mints a used baler at `condition = USED_MACHINE_CONDITION (58)`, `engineHours = 2000`, with `fullConditionValueCents = purchase_price_cents = 3,500,000¢` and `resaleValueCents = realisticResaleValueCents(...)`. The appraisal path computes `resaleValueAtCondition = 3,500,000 × 58/100 = 2,030,000¢`, then `appraisalResaleCents` applies `wear = min(0.6, 2000/5000) = 0.40`, `age = floor(2000/1000) × 0.05 = 0.10`, and the 0.25 retained haircut: `2,030,000 × 0.5 × 0.75 ≈ 761,250¢`. `scoreFarmRun`/`collectRawSums` reads `machine.resaleValueCents` at par in holding NAV, so buying a used baler for 1,837,500¢ destroys ~1,076,250¢ (≈58.6%) of NAV at the moment of purchase, before any work.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` `buy_machine` used branch (lines ~866–875, 1162–1196); `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (58), `#realisticResaleValueCents`, `#resaleValueAtCondition`, `#USED_MACHINE_SALE_HAIRCUT_PCT` (0.25); `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (wear/age/haircut formula); `src/farmbench/engine/scoring.ts#collectRawSums` (line ~781, machinery = Σ resaleValueCents); `src/farmbench/catalog/data/equipment.json` used price 1,837,500¢.

**Fix.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine`): stamp `resaleValueCents` from the same basis the NAV fold reads — either (a) mint used units at `used_price_cents` and let subsequent `withRecomputedResale` wear/haircuts depreciate them, or (b) keep the appraisal mint but disclose the 761,250¢ opening asset in the result and in `get_machinery_status` so the agent is not shown a 1,837,500¢ purchase that books as 761,250¢. Align the `fullConditionValueCents` basis with `machineBookValueCents` so a same-tick resale does not double-charge the haircut.

**Regression scenarios.**
- Positive: buy a used baler for 1,837,500¢; the NAV delta equals `−1,837,500 cash + minted asset at the disclosed basis`; an immediate `sell_machine`/auction reconciles exactly once with no second haircut.
- Negative: a used purchase followed by an immediate sale must not realize materially below the published condition/hours basis without disclosure; opening NAV must not silently drop ~59% of cash paid.

---

## BH-NEW-NAV-JUMP — New purchase mints unhaircut NAV, then drops ~25% on the first conditioned write

**Severity:** Medium · **Status:** Open

**Claim.** For a new baler the `buy_machine` handler stamps `resaleValueCents = costCents = 3,500,000¢` (full, no haircut). The first `applyMachineWear`/`withRecomputedResale` after work calls `realisticResaleValueCents`, which applies the 0.75 retained haircut: a near-new unit (condition ≈99.5, a few hours) mints ≈2.61M¢. A single work pass therefore erases roughly 875,000¢ (25%) of NAV that was present at acquisition, purely from the mint/write inconsistency rather than from physical wear.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` new branch (`resaleValueCents: costCents`); `src/farmbench/engine/machinery.ts#withRecomputedResale` and `#realisticResaleValueCents` (haircut 0.25 applied on every condition write); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` wear pass (lines ~308–510, calls `applyMachineWear`); `src/farmbench/engine/scoring.ts#collectRawSums`.

**Fix.** Same locus as BH-USED-NAV: apply the published appraisal/haircut consistently at acquisition (either stamp the haircut-adjusted value at purchase or defer it uniformly and disclose it), so the holding NAV of an unused new baler and one that has just started work are continuous.

**Regression scenarios.**
- Positive: NAV of a new baler immediately after purchase and after its first work pass differs only by actual condition/hours depreciation, not by a discrete 25% haircut step.
- Negative: a no-work tick must not change the baler's NAV; the first bale pass must not produce an unexplained ≈875,000¢ drop.

---

## BH-DEAD-CAL-BRANCH — Parallel baler-calibration branch targets a non-existent `L-<order.id>` forage lot

**Severity:** Medium · **Status:** Open (re-verified this pass; previously "historical, not re-verified")

**Claim.** `applyCalibrationConsequences` contains a bale branch that, when the baler calibration is overdue, looks up `forage.lots` by `candidate.inventoryLotId === \`L-${order.id}\`` and applies a 6% `qualityPct` debit to that lot. The live bale settlement mints its inventory lot as `L-FORAGE-<yearIndex>-<day>-<sequence>` (`canonicalForageInventoryLotId`), never `L-<order.id>`. The lookup therefore always returns `-1`, the quality debit can never fire, and only the `BALER_UNCALIBRATED` notice is emitted. The real, live baler-calibration debit already happens once in `applyForageWorkOrderCompletion` via `balerCalibrationLossPct`. The dead branch is a duplicate authority that misleads a reader into thinking a second settlement exists.

**Evidence (source-verified).** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (lines ~1406–1449, `inventoryLotId === \`L-${order.id}\``); `src/farmbench/core/ids.ts#canonicalForageInventoryLotId` (returns `L-FORAGE-...`); `src/farmbench/engine/forage.ts#baleForage` (line ~1135) and `#applyForageWorkOrderCompletion` (line ~1356–1368, `1 - balerCalibrationLossPct(balerOverdue)/100`); `src/farmbench/engine/calibration.ts#balerCalibrationLossPct` / `#BALER_MAX_QUALITY_LOSS_PCT` (6).

**Fix.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`: delete the dead bale branch and remove `bale_forage`/`bale_straw` from the early-skip predicate (lines ~1246–1250), leaving `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` as the single baler quality authority. If a separate machinery-side debit is genuinely wanted, key it on `canonicalForageInventoryLotId(yearIndex, day, lotSequence)` behind a single once-key and stop debiting in the forage path — never both.

**Regression scenarios.**
- Positive: an overdue baler applies exactly one 6% quality debit to the live forage lot and emits exactly one `BALER_UNCALIBRATED` notice.
- Negative: no lot with id `L-<order.id>` is ever minted; removing the dead branch changes no state hash for a calibrated baler and no notice count for an overdue one beyond the single live debit.

---

## BH-BALE-SETTINGS — No persisted bale density/size setting

**Severity:** Medium · **Status:** Open

**Claim.** The persona and the prompt trace a "bale density or size setting persist[ing] on the lot", and the machinery alert text speaks of an "overdue pickup/density setting". No such field exists: there is no `balerSettings`/`baleSettings`/density/size key on `MachineState`, `ForageLotRecord`, or the minted inventory lot (grep of `src/farmbench/engine` and `src/farmbench/tools` finds none). A mower analogue does exist (`MowerSettings` in `calibration.ts`, stamped via the mower branch). For the baler the only "setting" is `calibrationDays['baler']` — a boolean due-date stamp — plus a fixed 6% loss when overdue (`balerCalibrationLossPct(true) = 6`). There is no agent-controllable density/size value, no published band for it, and nothing density-like rides on the bale lot, so the advertised bale-setting seam is only partially wired.

**Evidence (source-verified).** `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#balerCalibrationLossPct`, `#BALER_MAX_QUALITY_LOSS_PCT` (6), `#MowerSettings` (analogue only); `src/farmbench/engine/machinery-system.ts:1447` (notice text "pickup/density setting"); `src/farmbench/engine/forage.ts#baleForage` lot record (fields: moisture, quality, quantity, value, combustion, grade — no density/size); absence of any `balerSettings` symbol in current source.

**Fix.** Add a bounded `balerSettings` seam in `src/farmbench/engine/calibration.ts` (e.g. `densityLevel` / `baleSizeM` with a published tolerance band), expose it through `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts`), stamp it on the persisted bale lot/inventory row in `src/farmbench/engine/forage.ts#baleForage`, and derive `balerCalibrationLossPct` from the persisted setting versus the published band rather than a fixed boolean debit. If density is intentionally not a player lever, remove the "density setting" wording from the alert and document the calibration as a binary service interval only.

**Regression scenarios.**
- Positive: configuring a baler density/size persists the value on the next minted bale lot and changes settled quality/value within the published bounded band; recalibration restores it.
- Negative: with no setting supplied, settlement stays neutral (no invented density value) and no new required argument appears on `configure_machine`.

---

## Resolved since prior audit (not re-reported as open)

- **BH-COLD-CAP** — annual cold-exposure cap now enforced (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` in `machinery.ts`, used in `machinery-system.ts#applyMachineColdExposure`); per-night 8% cap and decay remain. Resolved.
- **BH-WET-FUEL** — `scheduler/index.ts#reverseWorkOrderCosts` reverses posted fuel/wear on a blocked bale and requeues the order; baler has no onboard tank. Resolved.
- **COMMON-06, COMMON-08, F-EQ-02, invariants post-invoke, bale/forage loop** — resolved per the prompt notes and current source; see README.

Back to the [pack index](README.md).
