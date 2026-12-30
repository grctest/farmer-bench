# Prompt: The wind-drift-downwind-exposure farmer

Audit of `prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md`, re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree with both static source verification and fixed-seed runtime probes (seed `wind-drift`).

The lens is one narrow slice of the farm: **continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure, beyond binary label gates** — run through the public tool surface for a 365-day season.

## Verdict

**Partial — the continuous drift engine is live and consequential, but the agent-facing decision surface is internally inconsistent and the profit lens is a soil proxy.**

- **Technical support:** continuous drift risk (`driftComplaintRisk`), wind-scaled setback (`driftSetbackDistanceM`), geometric deposition (`driftDepositionFactor`), the spray hold/proceed gate (`sprayDriftDecision` wired into `spray_field` and observation), and the complaint → standing → NAV chain (`applySprayDriftComplaints`) all execute and mutate persisted state.
- **Decision-surface coherence:** **not** coherent. Two different tolerances are live (`0.25` in `get_drift_risk` vs `0.35` in `spray_field`/observation), the risk and deposition paths use **opposite wind-direction conventions (180° apart)**, `get_drift_risk`'s advertised `bufferM` argument is rejected by dispatch validation, and `driftGeometry.nearestTargetDistanceM` reports kilometres under a metre name.
- **Profit lens:** the committed counterfactual for this prompt is `soilLens('wind-drift-downwind-exposure-farmer', 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['sheltered', 'wind-drifted'])` — a soil proxy whose careful/control hashes are shared by 11 environmental lenses. No fixed-seed 365-day drift-specific economic differential exists.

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

