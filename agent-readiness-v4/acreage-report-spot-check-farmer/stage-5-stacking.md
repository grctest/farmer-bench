# Stage 5 — Stacking (acreage reporting, v4)

The multi-crop bookkeeping-key collision is fixed; CRP exclusivity is still one-sided and ARC benchmarks remain unverifiable.

**Works (FIXED AR-02).** `NON_PROGRAM_PREFIXES` in `src/farmbench/tools/registry/programs.ts:144-152` now includes `fsa_election_day:` and `fsa_acreage_day:`, so the keys written at `:626-655` no longer self-conflict with `programStackingConflict` (`engine/programs.ts#normalizeProgramId:46`, `#programStackingConflict:85`). Same-crop ARC/PLC conflict remains enforced.

**Still broken (AR-06/AR-07).** `recordArcBenchmark` (`engine/programs.ts:933-951`) still accepts agent-supplied `yieldsBuPerAcre`/`priceCentsPerBu` with no cross-check to `state.programs.aph` or field history. `enroll_crp` (`tools/registry/leases.ts:840-897`) appends `crp:<parcelId>` with no `programStackingAllowed` call, so EQIP/CRP exclusivity only holds when CRP is enrolled first. **Fix.** Bind benchmarks to real history; add the stacking gate to `enroll_crp`.
