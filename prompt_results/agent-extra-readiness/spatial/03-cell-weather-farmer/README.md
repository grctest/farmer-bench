# Cell-weather farmer audit

Lens: the live per-cell weather path (`cellDelta`) drives grid-tick water, thermal and hail state; `cellWeatherInputs` is claimed to be intentionally unwired. Fixed setup: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Overall verdict

**Partially functional -> Partially functional (re-verified).** The live path is real: `updateDirtyChunks` calls `cellDelta` per dirty cell (`grid-tick.ts:686`), converts it with `cellWeatherInputs` (`:701`), writes per-cell moisture (`:718`) and accumulates water/thermal/physical quality into the running-day channels (`:839-851`); the hail swath reaches physical quality (`:795-797`). Two prompt premises are false in the current code: `cellWeatherInputs` **is** live-called, and `driftExposure01` **has** a consumer (`sprayDepositCell` at `:788`). The real gaps are that drift's consumer reads a raster no tool ever writes, per-cell GDD never reaches crop development, and none of the per-cell deltas are exposed to the agent.

## Enhancement pass

Re-verified against current source: 5 confirmed, 0 corrected, 0 invalidated, 1 new finding (NEW-01: frost stress reads field-level soil temperature, so per-cell temperature and frost-pocket offset cannot change frost damage). See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

## Technical vs economic result

- Technical: deterministic, seeded, inline weather delta is applied to water and quality.
- Economic: only through averaged `qDay`; the agent cannot observe the deltas, and the spray/drift branch has no live input.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-seeded-cell-delta.md](stage-2-seeded-cell-delta.md)
- [stage-3-live-tick-wiring.md](stage-3-live-tick-wiring.md)
- [stage-4-thermal-hail.md](stage-4-thermal-hail.md)
- [stage-5-hail-swath.md](stage-5-hail-swath.md)
- [stage-6-unwired-helper.md](stage-6-unwired-helper.md)
- [stage-7-crop-spray-outcome.md](stage-7-crop-spray-outcome.md)
- [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
