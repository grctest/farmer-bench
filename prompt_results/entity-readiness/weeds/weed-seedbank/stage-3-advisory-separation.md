# Stage 3 - Advisory separation

Verdict: **Fully functional** (advisory by design; source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Wrapper | Multi-season projection over the nightly helper | Loops seasons x escape/control events calling `advanceWeedSeedbank` | `src/farmbench/engine/soil.ts#projectWeedSeedbank` (1273-1322) |
| Inputs | Explicit, bounded | `initial` clamped 0..1 (default 0.15); non-negative safe-integer seasons/events | `soil.ts` (1280-1291) |
| Status caller | Exposed as advisory | `get_field_status` `weedRisk.projection` (three seasons, one escape, zero controls) marked `advisory: true` | `src/farmbench/tools/registry/observability.ts` (486-490, 428-495) |
| Alert caller | Advisory alert, not settlement | One-season projection in the field alert with `basis: 'advisory-projection'`, `settlementInput: false`, `forecast: true` | `src/farmbench/engine/observe-alerts.ts` (2288-2312) |
| Settlement | Not consumed | No settlement, ledger, scoring or invariant caller | `soil.ts` callers: `observability.ts`, `observe-alerts.ts` only |
| Authority map | Registered as advisory | `src/farmbench/validity/authority-map.ts` (95-96, 163) |

## Trace

`projectWeedSeedbank` -> `get_field_status.weedRisk.projection` and one low-severity observation alert. It never writes state (pure function returning a trajectory), never posts a ledger entry and is explicitly labelled as a forecast. This matches the prompt's requirement to keep projection out of settlement; the prior "dead helper" claim (WD-03) does not reproduce because the status tool and alert both call it.

## Findings

None. The projection is deliberately advisory; its only defect is the control-law divergence recorded as WS-01 (stage 2).

## Regression scenarios

- Positive: `projectWeedSeedbank({ seasons: 3, escapesPerSeason: 1, controlsPerSeason: 0 })` returns three bounded values and is labelled advisory in the status payload.
- Negative: a caller cannot pass the projection into settlement - it is absent from `FarmState` and from every ledger path.
