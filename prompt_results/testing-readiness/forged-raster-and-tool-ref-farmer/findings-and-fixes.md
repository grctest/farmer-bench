# Findings and fixes

Ranked by severity. Runtime was not re-probed; findings are source-verified.

## H1 — `sprayDepositCell` is wired into the live grid tick despite the advisory-only design

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (spray call at 785-794); `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` (201); doc `lat.md/spatial-internals.md:13`; authority map `src/farmbench/validity/authority-map.ts:102-109, 160-168`
- **Why:** The design doc states no live engine system calls `sprayDepositCell`. In reality `applyGridTickToState` (called from `src/farmbench/engine/agronomy.ts:2208`) invokes it per cell and accumulates tissue damage into `layers.damage01`, which lowers physical quality and reaches harvest. The authority map itself lists it as a verified live engine call. Either the doc is stale or the kernel was wired by mistake; either way the "advisory kernel has no live caller producing tissue damage" invariant is false.
- **Exact fix:** Decide the intended authority. If advisory-only is intended, remove the `sprayDepositCell` call from `grid-tick.ts:785-794` and route spray damage through the settlement-owned spray path; then keep the doc and authority map consistent. If live is intended, update `lat.md/spatial-internals.md` and reclassify the symbol in `authority-map.ts`. Do not silently leave the contradiction.
- **Positive regression:** With the kernel unwired, a grid tick on treated cells leaves `layers.damage01` unchanged, and `authority-map` classifies the symbol as advisory-no-caller.
- **Negative regression:** If kept live, a treated cell's damage still caps at `SPRAY_DAMAGE_CAP` and physical quality still reflects it, with the doc and authority map agreeing.

## L1 — Registry installation is process-global and lost on reload

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/enabling-tool-integrity.ts#installedToolNames` (93-111), `validateRegisteredToolReference` (158-171)
- **Why:** Before installation the validator passes references through by documented design (`lat.md/scoring.md:71`). The installed set lives in a module global, so a module reload resets it and a reference is accepted again until session boot reinstalls names and asserts installation (`enabling-tool-integrity.ts:113-146`). The boot contract covers this, but any code path that validates after a reload but before boot would accept an unknown reference.
- **Exact fix:** Make validation fail closed by default for observation paths (use the strict variant everywhere observation output is built), or persist installation in a non-resettable module state and assert it at the start of `buildObservation`.
- **Positive regression:** After a simulated reload, `validateRegisteredToolReference('UNKNOWN_TOOL')` on an observation path returns `UNKNOWN_TOOL` rather than `ok: true`.
- **Negative regression:** Bare state fixtures that intentionally bypass installation keep their documented pass-through when using the non-strict API.
