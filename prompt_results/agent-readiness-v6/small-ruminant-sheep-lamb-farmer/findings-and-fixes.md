# Findings and fixes

All findings are **source-verified**; no runtime probe was run.

## F12-03 - Medium - Direct drench bypasses the catalog product/species rules, uses a literal withdrawal and has no once-guard

- **Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions:106-189`
  versus `src/farmbench/engine/herd-work.ts#runDrenchDecision:474-615`.
- **What:** the mustered session validates `TREATMENT_PRODUCT_RULES` by product
  and species, enforces one completion per session, and stamps the catalog
  `defaultWithdrawalTicks`. The direct `manage_livestock action=drench` path:
  - accepts any non-empty `product` string (no catalog rule, no species check);
  - hard-codes `withdrawalTicks = 48` (two days), which is shorter than the
    catalog default (e.g. 56) and can release meat/milk for sale early;
  - has no once-per-day/per-phase guard and no shared marker with the mustered
    path, so repeated direct calls each post 1,500c and append treatments, and a
    direct drench after a mustered session double-treats the mob.
- **Fix:** route the direct drench through the same product rule lookup and
  withdrawal derivation as `runDrenchDecision` (or a shared
  `drenchHerd(...)` helper), and add a per-herd/per-day claim stamp shared by
  both paths.
- **Positive regression:** `manage_livestock action=drench product=<catalog id>`
  stamps the catalog withdrawal, and a second call on the same herd/day returns
  `PRECONDITION_FAILED` with no ledger posting.
- **Negative regression:** a mustered drench session and a following direct
  call in the same day cannot both append a treatment; a product not licensed
  for sheep returns `PRODUCT_SPECIES_MISMATCH`.

## Resolved since the prior audit

- **F12-02** - `shearWool` now calls `recordCareTask(state, herdId, 'shear',
  clock)` before `applyWoolClip`, and the care task stamps
  `lastShearYearIndex`/`lastShearDay` (`src/farmbench/engine/care.ts:573-577`),
  which are exactly the fields `shearReliefActive` reads
  (`src/farmbench/engine/livestock-husbandry.ts:1811-1821`).
- **F12-01** (species-chore Night wiring) is confirmed: `runNightDomainPasses`
  calls `advanceSpeciesChoresNight` (`src/farmbench/engine/labor-system.ts:55`).

## Notes

- The wool clip is one authority shared by `shearWool` and the `husbandry_task`
  shear path (`applyWoolClip`), keyed by the herd year index and the
  `WOOL-<year>-<herd>` lot id, so a replay cannot mint a second lot.
- Economic viability is **not assessed**: it requires a fixed-seed 365-day run,
  which this source-only audit did not perform.
