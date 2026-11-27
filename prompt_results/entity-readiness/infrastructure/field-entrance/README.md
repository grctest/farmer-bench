# Entity readiness audit — `field_entrance` (FarmBench individual-entity audit)

Source-first, read-only audit of `plan-prompt/infra-04-field-entrance.md`. Writes confined to this folder.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — 180-day registration, inspection, Night failure, field/work-order block, construct/cash repair, status and NAV are live; storm damage and flood protection do not reach this kind. |
| Economic viability | **Not verifiable (source-only)** — no dispatcher probe. |

## Persona and evidence basis

- Fixed seed: `1` (recorded only; **no dispatcher probe**, no `bun test`, no live provider).
- Ruleset: `standard`; opening: canonical `createRun`; horizon: 365 days / 4 phases.
- Persona: an agent registers one field entrance, inspects on day 180, books a construction repair, and verifies a blocked work order becomes executable again.
- Evidence: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical (unused).

## Stage index

| # | Stage | File | Bottom line |
|---|---|---|---|
| 1 | Identity, registration and discovery | `stage-01-identity-registration-discovery.md` | `field_entrance` due 180, bounded, caller dueDay ignored |
| 2 | Inspection and condition decay | `stage-02-inspection-condition-decay.md` | Exact formula and seeded stream live |
| 3 | Night failure and notices | `stage-03-night-failure-notices.md` | Risk/notice live; due notice repeats |
| 4 | Field blocking and work gating | `stage-04-field-blocking-work-gating.md` | Scheduler/housing/irrigation gates live |
| 5 | Build, repair and restoration | `stage-05-build-repair-condition-restoration.md` | Cash + construct paths live |
| 6 | Enterprise service interaction | `stage-06-enterprise-service-interaction.md` | Drainage derate 0.8, tiled fields only |
| 7 | Storm, flood and weather damage | `stage-07-storm-flood-weather-damage.md` | Storm never reaches assets; protection rejects ids |
| 8 | Observation and alerts | `stage-08-observation-alerts.md` | Full status rows live |
| 9 | NAV, write-down and scoring | `stage-09-nav-write-down-scoring.md` | NAV bucket live; two pricers |
| 10 | Failure modes and recovery | `stage-10-failure-modes-recovery.md` | Specific codes, no free condition |
| 11 | Profit, invariants and repeatability | `stage-11-profit-invariants-repeatability.md` | State durable; economics not probed |

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Top findings

- **ENT-01 [High]** Live storm-damage caller omits `assetIds`; infrastructure assets are skipped.
- **ENT-02 [Medium]** `protect_flood_assets` rejects field-entrance ids.
- **ENT-03 [Medium]** Drainage service derate (0.8) persisted only for tiled fields.
- **ENT-04 [Medium]** Nightly due-inspection notice repeats until inspection.
- **ENT-05 [Low]** Two divergent infrastructure NAV pricers.

Evidence legend: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical.
