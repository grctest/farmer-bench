# Findings and fixes — chicken farmer

Ranked by severity. Counts: **Critical 0 · High 1 · Medium 2 · Low 1.**

---

## CHK-A — Registering an already-laying flock suppresses egg output for 126 days

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#registerPoultryCycle` (seed batch `:147-165`) → `src/farmbench/engine/poultry.ts#layerAgeFactor` (`:486-504`) → `src/farmbench/engine/livestock-tick-helpers.ts#dailyProductUnitsFor` (`:542-550`)
- **Why:** `registerPoultryCycle` seeds a `phase: 'laying'` batch but stamps `placementYearIndex/placementDay` with the registration day. `layerAgeFactor` returns `0` while `ageDays < PULLET_REARING_DAYS` (126). `dailyProductUnitsFor` multiplies daily egg units by `layerCycle.multiplier`, which is therefore `0` for the first 126 days after opting in. The comment on `registerPoultryCycle` says it seeds a starting laying batch for an already-stocked herd, so the zero is contrary to intent.
- **Fix:** In `registerPoultryCycle`, seed the batch with a placement stamp offset back by `PULLET_REARING_DAYS` (or add a `mature: true` flag on `PoultryBatchState` and short-circuit `layerAgeFactor` to `1` for it). Prefer the explicit flag so the age readout stays truthful.
- **Positive regression:** On day 10, register a 100-head layer herd with no prior cycle; after the next Night tick, egg accrual is > 0 and the batch reports a non-zero lay multiplier.
- **Negative regression:** A batch created through `set_eggs` → `place` in rearing phase still has multiplier `0` until it reaches 126 days of age.

---

## CHK-B — `set_eggs` charges for eggs it never plans when batches are near the cap

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#setIncubatorEggs` (`:206-232`, cost at `:243`)
- **Why:** The hard rejection only fires when `cycle.batches.length >= MAX_POULTRY_BATCHES`. The planning loop stops at `MAX_POULTRY_BATCHES` total batches, but `costCents = totalEggs * HATCHING_EGG_COST_CENTS` charges for every requested egg. With e.g. 6 existing batches and 3500 eggs requested (≤ 500×12), only 6×500 = 3000 eggs are planned while 3500 are charged.
- **Fix:** Compute `plannedEggs` first, then either reject with `VALIDATION_ERROR` when `plannedEggs` sum `< totalEggs`, or charge `plannedEggs.reduce((a,b)=>a+b,0) * HATCHING_EGG_COST_CENTS`. Return the planned count in `data` either way.
- **Positive regression:** Seed 6 batches, request 3500 eggs → charge equals planned eggs × 120 (or the call is refused with a capacity payload) and `batchesPlanned` matches the charged eggs.
- **Negative regression:** Seed 0 batches, request 500 eggs → charge 60 000 cents and one batch.

---

## CHK-C — `manage_poultry status` reports a lay multiplier that disagrees with the tick

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/poultry.ts:249` calling `layerLayMultiplier(batch)` without the clock, versus `src/farmbench/engine/livestock-tick-helpers.ts:344-347` passing `clock`.
- **Why:** `layerAgeFactor` returns `1` when no clock is supplied. Status therefore shows the mature-baseline multiplier for a young or freshly seeded batch whose real tick multiplier is lower (or zero). The agent sees production that does not occur.
- **Fix:** Pass `state.clock` into `layerLayMultiplier` in the status handler and include `ageDays`/`mature` in the payload.
- **Positive regression:** For a day-10 seeded batch, `status.layMultiplier` equals the value used by the tick (0).
- **Negative regression:** For a mature batch both values remain equal and non-zero.

---

## CHK-D — Design-doc references in the audit contract point at archived files

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do not exist; the content lives in `latest_plans/archive/`.
- **Why:** The scenario prompt tells the auditor to treat these as the current implementation map under `lat.md/`. Following them literally yields missing-file reads and risks using archived status as current truth.
- **Fix:** Restore/refresh current versions under `lat.md/` or update the prompt reference list to the actual current location and mark archived copies as historical.
- **Positive regression:** Every path named in the prompt resolves to an existing file.
- **Negative regression:** A link checker flags `lat.md/agent-readiness.md` as missing.
