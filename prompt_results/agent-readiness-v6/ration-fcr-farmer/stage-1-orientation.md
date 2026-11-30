# Stage 1 — Orientation — ration-and-FCR farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**. Parameters (not probed): `--seed 1`, `standard`, default opening scenario, 365 days / 1,460 ticks.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Observation / recovery | Evidence class |
|---|---|---|---|---|
| `get_herd_status`, `manage_livestock` (`inspect`/`reserves`/`growth_curve`), `get_winter_ration` | `tools/livestock/livestock.ts`, `tools/registry/observe.ts`, `*` | `engine/livestock-reserves.ts#reserveQualityReport`, `engine/livestock-ration.ts#thermalBandsForDay` | phase needs, feed/water cover, quality, weight, condition; ration/shortage readings state-derived | source-verified |

## Complete trace

Reads name the next feeding/water action. FCR itself is not shown because `gainPerKgFeed`/`herdRationStatus` have no caller (RF-04).

## Findings touching this stage

- **RF-04 (Low) — no live FCR readout in observation.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
