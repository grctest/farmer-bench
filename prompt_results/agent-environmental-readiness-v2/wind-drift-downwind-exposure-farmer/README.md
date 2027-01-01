# Prompt: The wind-drift-downwind-exposure farmer

Audit of `prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md`, re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree with both static source verification and fixed-seed runtime probes (seed `wind-drift`).

The lens is one narrow slice of the farm: **continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure, beyond binary label gates** — run through the public tool surface for a 365-day season.

## Verdict

**Implemented — the continuous wind-drift engine is live, internally coherent, and exposed end-to-end through the public tool surface.**

- **Technical support:** continuous drift risk (`driftComplaintRisk`), wind- and direction-scaled setback (`driftSetbackDistanceM`), geometric deposition (`driftDepositionFactor`), the spray hold/proceed gate (`sprayDriftDecision` wired into `spray_field` and observation), and the complaint → standing → NAV chain (`applySprayDriftComplaints`) all execute and mutate persisted state.
- **Decision-surface coherence:** **coherent.** `DRIFT_RISK_TOLERANCE` (0.25) is the single tolerance authority for `get_drift_risk`, the `spray_field` gate and observation; all authorities share the meteorological ("from") wind convention through `downwindBearingDeg`; `get_drift_risk`'s `bufferM`/`cropId`/`fieldId` arguments are admitted by its closed provider schema; `driftGeometry.nearestTargetDistanceM` reports metres and points at `get_drift_risk`; forecasts publish a `windDirectionDeg` band; gate, observation and settlement share the regime-aware weather resolver.
- **Profit lens:** the counterfactual is a wind-drift geometry lens (`windDriftLens`): identical soil, field location × wind direction × neighbour distance priced through `driftDepositionFactor`. The committed baseline hash is intentionally not regenerated in this pass (recorded in `verification.md`).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Source symbol anchors (prompt §4) | 13/13 resolve, exported, called beyond declaration | `source-verified` |
| `get_drift_risk` dispatcher probe (seed `wind-drift`, day 1) | OK, risk `0.229`, decision `PROCEED` | `runtime-probed` |
| `get_drift_risk` with `bufferM: 60` | `VALIDATION_ERROR` — `must NOT have additional properties` | `runtime-probed` |
| `spray_field` gate on day 17 (wind 10.5 m/s, dir 108) | `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED`, risk `0.594`, tolerance `0.35` | `runtime-probed` |
| `get_field_status` + `get_observation` wind/drift readouts | wind speed + direction surfaced; `driftGeometry` present | `runtime-probed` |
| Tolerance split (`get_drift_risk` 0.25 vs gate 0.35) | `304` days > 0.25 vs `214` days > 0.35 on seed `wind-drift` | `runtime-probed` + arithmetic |
| Direction convention flip | Day 29 shows `windTowardSensitive: true` and `depositionFactor: 0` for the same target | `runtime-probed` |
| Complaint consequence | Day 17 complaint: standing 50→44, NAV `standingCents` 0→-2,400 (`-$24`) | `runtime-probed` |
| Setback wind sensitivity | Flat at base for wind ≤ 5 m/s; only `50/365` days above 5 m/s on seed `wind-drift` | `runtime-probed` + arithmetic |
| Profit lens | `soilLens` proxy; hash shared with 11 other environmental lenses | `source-verified` |
| Drift unit tests | `complaint-record-authority` 11/11; `workers-neighbour-farmer` 20/20; `enh-slice-17b` 13/13 | `runtime-probed` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands and raw observations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes
- [01-orientation.md](01-orientation.md) — what the agent can see (wind speed/direction, forecasts, neighbours)
- [02-setback.md](02-setback.md) — does setback scale from wind speed and direction?
- [03-deposition.md](03-deposition.md) — does deposition continuously price target vs off-target?
- [04-spray-decision.md](04-spray-decision.md) — hold or proceed on computed risk, not a binary gate
- [05-neighbour-exposure.md](05-neighbour-exposure.md) — downwind distance/direction → complaint risk
- [06-consequence.md](06-consequence.md) — complaints → standing → future operations
- [07-profit.md](07-profit.md) — does wind-smart timing pay?

## Method

- Read-only audit. `src/`, tests, catalogs, config and `lat.md/` were not modified. `prior/` and `probes/` were not touched.
- Evidence classes used: `source-verified` (file/symbol inspected in the current tree), `runtime-probed` (fixed-seed dispatcher or engine call executed in this pass), `arithmetic-derivation` (counts computed from the above).
- Probe scripts were run from `/tmp` against `bun run` and invoked the public dispatcher (`createSession` + `invokeTool`) or the exported engine seams directly; nothing in the repository was written.

