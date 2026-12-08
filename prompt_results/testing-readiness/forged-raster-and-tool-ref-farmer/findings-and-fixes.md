# Findings and fixes

Ranked by severity. Runtime was not re-probed; findings are source-verified.

## H1 (High -> Medium) - `sprayDepositCell` is wired into the live grid tick despite the advisory-only design

- **Severity:** Medium (re-graded from High; the live wiring is corroborated as intended by `lat.md/crops.md:21` and the authority map, so the actionable defect is the contradictory advisory-only claim, not an unintended economic path)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (spray call at 785-794); `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` (201); doc `lat.md/spatial-internals.md:13`; authority map `src/farmbench/validity/authority-map.ts:102-109, 160-168`
- **Why:** The design doc states no live engine system calls `sprayDepositCell`. In reality `applyGridTickToState` (called from `src/farmbench/engine/agronomy.ts:2208`) invokes it per cell and accumulates tissue damage into `layers.damage01`, which lowers physical quality and reaches harvest. The authority map itself lists it as a verified live engine call. Either the doc is stale or the kernel was wired by mistake; either way the "advisory kernel has no live caller producing tissue damage" invariant is false.
- **Exact fix:** Decide the intended authority. If advisory-only is intended, remove the `sprayDepositCell` call from `grid-tick.ts:785-794` and route spray damage through the settlement-owned spray path; then keep the doc and authority map consistent. If live is intended, update `lat.md/spatial-internals.md` and reclassify the symbol in `authority-map.ts`. Do not silently leave the contradiction.
- **Positive regression:** With the kernel unwired, a grid tick on treated cells leaves `layers.damage01` unchanged, and `authority-map` classifies the symbol as advisory-no-caller.
- **Negative regression:** If kept live, a treated cell's damage still caps at `SPRAY_DAMAGE_CAP` and physical quality still reflects it, with the doc and authority map agreeing.
- **Re-verified:** `src/farmbench/engine/spatial/grid-tick.ts:785-794` calls the kernel and writes `layers.sprayDeposit`/`layers.damage01`; `src/farmbench/engine/agronomy.ts:2208` is the live caller; `src/farmbench/validity/authority-map.ts:103-108,160-168` classifies it live (source-verified). `lat.md/crops.md:21` also documents the live path, so the outlier claim is `lat.md/spatial-internals.md:13`.
- **Improved fix:** The original fix covers only the grid-tick call. Two more surfaces must move with it: `src/farmbench/engine/spatial/reserved-kernels.ts:109` delegates to `sprayDepositCell` when reserved raster kernels are enabled, and `src/farmbench/validity/authority-map.ts:106-107` names a stale call site (`grid-tick.ts:712`; the call is at `785`). If advisory-only is intended, remove both calls and reclassify the symbol; if live is intended (as `lat.md/crops.md:21` already states), correct `lat.md/spatial-internals.md:13`, keep the authority-map classification and only refresh its line reference. Regression: with the doc corrected, a reader of either doc sees the same authority; with the calls removed, `layers.damage01` stays unchanged on a grid tick and the authority map reports no live caller.

## L1 — Registry installation is process-global and lost on reload

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/enabling-tool-integrity.ts#installedToolNames` (93-111), `validateRegisteredToolReference` (158-171)
- **Why:** Before installation the validator passes references through by documented design (`lat.md/scoring.md:71`). The installed set lives in a module global, so a module reload resets it and a reference is accepted again until session boot reinstalls names and asserts installation (`enabling-tool-integrity.ts:113-146`). The boot contract covers this, but any code path that validates after a reload but before boot would accept an unknown reference.
- **Exact fix:** Make validation fail closed by default for observation paths (use the strict variant everywhere observation output is built), or persist installation in a non-resettable module state and assert it at the start of `buildObservation`.
- **Positive regression:** After a simulated reload, `validateRegisteredToolReference('UNKNOWN_TOOL')` on an observation path returns `UNKNOWN_TOOL` rather than `ok: true`.
- **Negative regression:** Bare state fixtures that intentionally bypass installation keep their documented pass-through when using the non-strict API.
- **Re-verified:** `src/farmbench/engine/enabling-tool-integrity.ts:93,158-171` (source-verified). The strict variant (`:139-146`) has no production caller; installation is asserted at session boot (`src/farmbench/runner/dispatcher.ts:384`) and at registry construction (`src/farmbench/tools/registry.ts:839`), so the reload window is real but only reachable after a module reload before boot.

## New findings (enhancement pass)

## NEW-01 (Low) - Authority-map rationale cites a stale grid-tick line

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/authority-map.ts:106-107` (rationale for `sprayDepositCell`)
- **Why:** The rationale says the kernel is "Called at grid-tick.ts:712", but the live call is at `src/farmbench/engine/spatial/grid-tick.ts:785-794`, and `src/farmbench/engine/spatial/reserved-kernels.ts:109` is a second opt-in caller when reserved raster kernels are enabled. A reader following the cited line lands on unrelated code.
- **Exact fix:** Update the rationale to cite `grid-tick.ts:785-794` (and the reserved-kernels caller); keep the `advisory-with-caller` class unless H1 resolves the other way.
- **Positive regression:** The cited line contains the `sprayDepositCell` call and the authority report still lists the symbol in `VERIFIED_LIVE_ENGINE_CALLS`.
- **Negative regression:** No other authority entry's rationale changes and classifications stay stable.

## Enhancement pass summary

- H1 - Corrected (High -> Medium): the live call and the doc contradiction are confirmed; the wiring is documented as intended in `lat.md/crops.md:21` and the authority map, so the actionable defect is the stale advisory-only claim. Fix expanded to the reserved-kernels path.
- L1 - Confirmed (Low).
- NEW-01 - New (Low): stale grid-tick line in the authority-map rationale.

Counts: confirmed 1, corrected 1, invalidated 0, new 1.
