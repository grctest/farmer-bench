# Audit index — 01-burn-threshold-farmer

**Prompt:** `prompts/extra-prompts/spatial/01-burn-threshold-farmer.md`  
**Lens:** Per-cell burn thresholds match legacy scalars and never mean-dilute partial coverage.  
**Verdict:** PARTIAL — threshold parity holds; applied deposits disconnected and coverage diluted

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — per-cell nutrient/spray state | Gap: tools expose no cell quality |
| 02-threshold-table.md | Threshold table | Works as documentation; unwired as authority |
| 03-burn-evaluation.md | Burn evaluation | Works for parity; not for tool-applied deposits |
| 04-partial-coverage.md | Partial coverage | Broken — mean dilution |
| 05-live-callers.md | Live callers | Mixed |
| 06-ruleset-gating.md | Ruleset gating | Works (enforcement), doc gap |
| 07-damage-settlement.md | Damage settlement | Works for grid-origin damage; gaps on applied damage |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — mechanic not observable in seeded year |

## What works

- `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:254-301`) is the single burn arithmetic used by both scalar (`crop-nutrients.ts:292`) and grid (`kernels.ts:155`) paths; the old local 2.5×/10× constants are gone (source-verified).
- Threshold magnitudes (`N_BURN_FLOOR`, `PK_BURN_RATIO_TRIGGER`=25 with `PK_BURN_MIN_SOIL_KGHA`=1500, `SPRAY_OVER_RATE_TRIGGER`=1.5) are documented in `lat.md/spatial-internals.md#Cell nutrient and spray health:59-61` and implemented once (source-verified).
- Ruleset gating is correct: `gridTickEnabled` (`grid-tick.ts:287-292`) returns false for `standard` and requires grid ref + zones otherwise (source-verified).
- `qDayForCell` (`spatial-nutrients-spray-health.ts:1164`) throws unless sensitivities sum to 1 and uses a bounded geometric blend (source-verified).
- Damage reaches settlement through `gridQualityFactorFor` and `qDayRollup` → `qDayByZone`/field quality → scoring (source-verified).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | High | Tool applications update zoneSoils, never the grid N/P/K rasters driving burn |
| F2 | High | qDayRollup averages unworked cells: [0.3,1] → 0.65, not worked-only 0.30 |
| F3 | Medium | Threshold table unwired; constants/burnFactorsForSoil are the real authority |
| F4 | Medium | qDay/burn fields absent from all tool reads |
| F5 | Medium | Realism-only caveat absent from standard-facing docs |
| F6 | Low | sprayDepositCell dead; grid physical quality hail-only |

## Now-fixed / resolved

- **Prior "2.5×/10× local kernel constants" finding is stale** — Current `kernels.ts:155` imports and calls the shared `burnFactorsForSoil`; threshold parity with the scalar path holds (source-verified). Retain the regression test as the guard. (source-verified)
- **Mask-cap silent-null claim (prior audit) is stale** — `work-orders.ts:1036-1039` calls `noteMaskFallback`, routed to live effects at `scheduler/index.ts:959-965` (source-verified). (source-verified)

Threshold parity and ruleset gating are live. Blockers are raster writeback (F1), within-zone dilution (F2) and observability (F4).

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
