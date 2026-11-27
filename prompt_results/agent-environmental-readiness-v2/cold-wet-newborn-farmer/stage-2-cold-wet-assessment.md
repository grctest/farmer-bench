# Stage 2 — Cold-wet assessment

**Question:** are wet-cold conditions actually detected by `assessColdWetNewborn`, and what flags does it return?

## Source-verified mechanics

- `assessColdWetNewborn(input)` (`src/farmbench/engine/livestock-ration.ts:1063-1118`) multiplies four factors: shelter (barn 0, shelter 0.25, windbreak 0.55, open 1), wet bedding 0.4 vs damp 1, cold (tMin ≥10 → 0; ≥0 → 0.4; ≥−10 → 0.7; else 1), rain (0 mm → 0.3; <5 → 0.6; else 1).
- Exposure < 0.1 returns `SHELTER_OK` with zero penalty/loss; otherwise `COLD_WET_RISK` with `healthPenalty = exposure*2`, `newbornLossShare = min(0.3, exposure*0.3)` when `newborn === true`, `outputMultiplier = 1 - min(0.3, exposure*0.25)` and a descriptive note (`:1107-1117`).
- The tick supplies `shelterKind: herd.shelterKind ?? 'open'`, `beddingDry` from the persisted care stamp, `tMinC/precipMm` from regime-aware weather, and `newborn` from calving/days-since-birth (`livestock-husbandry.ts:520-538`).
- `get_herd_status` and `get_observation` call the same helper with their (inconsistent) bedding windows, so the verdict shape is consistent even where the inputs are not.

## Gaps / broken

- The assessment is invoked only when `herd.shelterKind !== undefined || newborn` (`livestock-husbandry.ts:520`). An adult-only herd on open ground with no shelter seam is never assessed — intended scope, but it means "open" is the implicit default without an explicit risk row.
- The `newbornLossShare` is capped at 0.3 and applied to `newbornHeadFor(herd)`, which falls back to the **whole herd** when no `newbornHead` seam exists (`livestock-husbandry.ts:132-138`), so an untracked newborn cohort can lose up to 30% of all head.

**Verdict:** works; detection is real and shared. **Runtime-probed: none.**
