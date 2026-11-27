# Grain dryer — agentic readiness audit (individual entity)

Entity: `grain_dryer` ("Grain dryer"). One narrow end-to-end audit of this single dryer, its `DryerState`, the provisional 500 bu/h capacity and 0.02 gal/bu/point fuel figure against the calibrated 0.018–0.022 band, batch planning, safe storage/aeration/heat-damage physics, the `grain_dryer_controller` automation asset, commercial-drying alternative, ledger/NAV settlement, failure modes and a second season. Work was source-first and read-only against `src/`, tests, catalogs, config and `lat.md/`; output is confined to this folder. Runtime dispatcher probes were **not authorized**; no `bun test`, full check chain, or live provider was run.

## Bottom line

| Result | Verdict |
|---|---|
| Overall | **Partially functional** (source-verified; runtime not re-probed) |
| Technical support | **Partially functional** — the `manage_storage dry_batch` loop, its weather/quality gates and the controller asset are wired, but there is no persisted dryer fixed asset, no dryer-owned calibration/fuel burn, no dryer condition/breakdown/repair/resale path, and several advertised settings are caller-controlled |
| Economic viability | **Not verifiable** — no authorized fixed-seed run; the committed scripted-year reference dries a wet lot before sale but does not buy or own a dryer, and one seed cannot establish dryer profitability |

Finding counts: **Critical 1 · High 5 · Medium 6 · Low 2** (14 total).

Top findings: DRYER-001 (no persisted dryer fixed asset/`DryerState`), DRYER-002 (caller `availableHours` bypasses the 500 bu/h throttle), DRYER-003 (fuel gallons display-only; calibrated 0.018–0.022 band unused), DRYER-004 (controller runs separate provisional math), DRYER-005 (no dryer condition/breakdown/storm/repair path), DRYER-006 (caller-controlled heat damage re-applied on no-op re-dry, skipped over capacity).

## Stage index

| Stage | Document | Stage verdict |
|---|---|---|
| 1 — Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Not functional for the dryer asset; controller acquisition pass |
| 2 — Capability and compatibility | `stage-02-capability-compatibility.md` | Partially functional |
| 3 — Best and worst conditions | `stage-03-best-worst-conditions.md` | Partially functional |
| 4 — Settings and calibration | `stage-04-settings-calibration.md` | Partially functional |
| 5 — Operation and capacity | `stage-05-operation-capacity.md` | Partially functional |
| 6 — Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Partially functional |
| 7 — Repair and parts | `stage-07-repair-parts.md` | Partially functional |
| 8 — Winter, cold and storm exposure | `stage-08-winter-cold-storm.md` | Partially functional |
| 9 — Interaction with crops, livestock and storage | `stage-09-crop-livestock-storage.md` | Partially functional |
| 10 — Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Partially functional |
| 11 — Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional |
| 12 — Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (economics not verifiable) |

Each stage document contains an evidence matrix, the full tool/registry → handler → engine → scheduler/Night → observation → ledger/scoring → invariant trace with exact `file:line` symbols, a seven-gate assessment, and its stage verdict.

## Supporting documents

- `findings-and-fixes.md` — 14 ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — evidence policy, persona parameters, gate application, trace coverage and limitations.

## Evidence policy

`source-verified` = current `src/` read directly; `committed-artifact` = design docs/reference baselines (dated, not proof of current runtime); `runtime-probed` = none; all runtime-dependent claims marked **not re-probed**. Persona parameters recorded (seed 1 selected but not executed, `standard` ruleset, canonical opening, 365-day horizon) live in `verification.md`. A source-only audit establishes defects/impossibilities but never claims runtime success.
