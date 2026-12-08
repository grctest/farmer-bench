# One-metre-grid farmer audit

Lens: a 1 m grid allocates rasters, ticks 1460 times and degrades visibly past the mask cap. Fixed setup: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Overall verdict

**Partially functional -> Partially functional (re-verified).** The 1 m grid is genuinely allocated and advanced: the opening field carries a 1 m `gridRef`, `ensureFieldGrid` allocates 27 layers per cell through `allocFieldGrid`, and `GRID_TICKS_PER_YEAR` is 1,460 with `applyGridTickToState` running every phase. The degradation story is weak: work-order coverage defaults to `cellM: 10`, and when an agent asks for 1 m the 40-acre opening (161,800 cells) exceeds `WORK_ORDER_MASK_CELL_CAP` (100,000) so coverage silently falls back to permille bands with only an effect-stream note.

## Enhancement pass

Re-verified against current source: 7 confirmed, 0 corrected, 1 invalidated, 0 new findings. P4-L1 is invalidated: `field.gridRef` uses the persisted `GridRef` from `state/realism-contracts.ts`, a different interface from `spatial/grid.ts#GridRef`, not a mismatched shape. See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

## Technical vs economic result

- Technical: 1 m geometry, allocation, deterministic addressing and 1,460-phase cadence are live. Coverage at 1 m is not usable on a realistic field.
- Economic: grid quality reaches harvest and NAV, but the 1 m coverage mask never drives the deposit.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-geometry.md](stage-2-geometry.md)
- [stage-3-allocation.md](stage-3-allocation.md)
- [stage-4-addressing.md](stage-4-addressing.md)
- [stage-5-tick-cadence.md](stage-5-tick-cadence.md)
- [stage-6-coverage-cap.md](stage-6-coverage-cap.md)
- [stage-7-visible-degradation.md](stage-7-visible-degradation.md)
- [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
