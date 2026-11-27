# Entity readiness audit — `culvert` (FarmBench individual-entity audit)

Source-first, read-only audit of `plan-prompt/infra-02-culvert.md`. Writes confined to this folder.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — 120-day registration, inspection, Night failure, field block, repair, status and NAV are live; storm damage and flood protection do not reach this kind. |
| Economic viability | **Not verifiable (source-only)** — no dispatcher probe or fixed-seed cost-vs-benefit season. |

## Persona and evidence basis

- Fixed seed: `1` (recorded only; **no dispatcher probe**, no `bun test`, no live provider).
- Ruleset: `standard`; opening: canonical `createRun`; horizon: 365 days / 4 phases.
- Persona: an agent registers one culvert, inspects on day 120 and each due date, watches condition/flood damage, books repair through `construct`, and verifies field access reopens.
- Evidence: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical (unused).

## Stage index

| # | Stage | File | Bottom line |
|---|---|---|---|
| 1 | Identity, registration and discovery | `stage-01-identity-registration-discovery.md` | `culvert` due 120, bounded, caller dueDay ignored |
| 2 | Inspection and condition decay | `stage-02-inspection-condition-decay.md` | Exact formula and seeded stream live |
| 3 | Night failure and notices | `stage-03-night-failure-notices.md` | Risk/notice live; due notice repeats |
| 4 | Field blocking and work gating | `stage-04-field-blocking-work-gating.md` | Scheduler/housing/irrigation gates live |
| 5 | Build, repair and restoration | `stage-05-build-repair-condition-restoration.md` | Cash + construct paths live |
| 6 | Enterprise service interaction | `stage-06-enterprise-service-interaction.md` | Drainage derate 0.55, tiled fields only |
| 7 | Storm, flood and weather damage | `stage-07-storm-flood-weather-damage.md` | Storm never reaches assets; protection rejects ids |
| 8 | Observation and alerts | `stage-08-observation-alerts.md` | Full status rows live |
| 9 | NAV, write-down and scoring | `stage-09-nav-write-down-scoring.md` | NAV bucket live; two pricers |
| 10 | Failure modes and recovery | `stage-10-failure-modes-recovery.md` | Specific codes, no free condition |
| 11 | Profit, invariants and repeatability | `stage-11-profit-invariants-repeatability.md` | State durable; economics not probed |

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Top findings

- **CUL-01 [High]** Live storm-damage caller omits `assetIds`; `applyStructureWeatherDamage` skips all infrastructure assets.
- **CUL-02 [Medium]** `protect_flood_assets` accepts only structure/machine ids, so culvert ids are rejected `UNKNOWN_ASSET`.
- **CUL-03 [Medium]** Drainage service derate is persisted only for tiled fields; an untiled field sees no persisted consequence.
- **CUL-04 [Medium]** Nightly `INFRASTRUCTURE_INSPECTION_DUE` notice repeats until inspection.
- **CUL-05 [Low]** Two divergent infrastructure NAV pricers; only the scoring one is live.

Evidence legend: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical.
