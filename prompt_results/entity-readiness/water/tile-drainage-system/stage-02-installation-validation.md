# Stage 2 — Installation and validation

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `install_tile` in `tools/registry/field-work.ts` (field-work domain, M/A/E phase) |
| Reachable | PASS | requires an untiled field and soil temperature >0 °C |
| Executed | PASS | validates via `validateTileSystem`, catches `RangeError` into `VALIDATION_ERROR` |
| Effective | PASS | `installTile` writes `tileInstalled:true` + validated grid; `tileInstallationCostCents` = 95,000¢/acre |
| Observable/recoverable | PASS | `field is already tiled` duplicate rejection before any posting; out-of-range rejection is non-destructive |
| Settled/durable | PASS | one ledger entry; cash debited once; grid persisted |
| Repeatable | PASS | second install is a specific rejection, not a doubled grid |

**Trace:** `invokeTool` → `install_tile` (`:1045-1150`) → `validateTileSystem` (`tile-drainage.ts:93`) → `installTile` (`:154`) → `postLedgerEntry` once → `assertStateInvariants`. **Evidence class:** `source-verified`. No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
