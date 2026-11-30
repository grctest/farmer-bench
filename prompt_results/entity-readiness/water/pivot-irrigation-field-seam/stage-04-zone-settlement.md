# Stage 4 — Zone settlement

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `set_variable_irrigation` (`crop-animal-expansion.ts:266`), `apply_imagery_prescription` (`imagery.ts:308`) |
| Reachable | PASS | bounded zone multipliers validated before booking |
| Executed | PASS | `settleVariableIrrigation(field, appliedMm)` at `water-rights.ts:1200` |
| Effective | PASS | per-zone effective mm weighted by acres; multiplied by stage × uniformity × setback; right litres consumed with state-derived energy cost |
| Observable/recoverable | PASS | per-zone rows in `get_field_status` |
| Settled/durable | PASS | one ledger posting; `appliedMm` clamped to remaining right/capacity |
| Repeatable | PASS | deterministic zone math |

`setVariableIrrigation` caps zone count and multiplier bounds; no caller-supplied economics label can change the bill. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
