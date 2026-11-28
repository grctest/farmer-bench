# neighbour town (Milltown) — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial. Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b051-reaudit (fixed; no public-dispatcher probe authorized)`
- Ruleset: shipped catalog (`neighbours.json`, `community.ts`, `DONATION_COUNTERPARTY_KINDS`)
- Opening scenario: opening farm discovers `neighbour-town` (town, 2.5 km south, `DONATION_COUNTERPARTY_KINDS` member) and works donation/town-facing interaction.
- Horizon: 365-day crop year; second-year paths source-only.
- Evidence: all claims **source-verified** by direct reads of current source; runtime **not re-probed**. Prior reports are committed-artifact/historical only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-1-identity-and-catalog.md` | Fully functional |
| 2 Discovery and interaction | `stage-2-discovery-and-interaction.md` | Partially functional |
| 3 Standing and effect | `stage-3-standing-and-effect.md` | Mostly functional |
| 4 Spatial and setback interaction | `stage-4-spatial-and-setback.md` | Partially functional |
| 5 Reputation consequences | `stage-5-reputation-consequences.md` | Fully functional |
| 6 Observation and alerts | `stage-6-observation-and-alerts.md` | Mostly functional |
| 7 Failure modes and recovery | `stage-7-failure-modes-and-recovery.md` | Partially functional |
| 8 Profit, invariants and repeatability | `stage-8-profit-invariants-repeatability.md` | Not verifiable (source-only) |

## Findings

| ID | Severity | Summary |
|---|---|---|
| NB-01 | Medium | `trade_with_neighbour` accepts non-commercial neighbour kinds |
| NB-02 | Low | Town drift exposure unconditional (no distance gate) |
| NB-03 | Low | NAV prices neighbour standing but donated points undisclosed |
| TO-01 | Medium | Town donation eligibility is kind-based; 2.5 km unused by a town-facing gate |

All four re-verified present; none fixed. See `findings-and-fixes.md`, `verification.md`.
