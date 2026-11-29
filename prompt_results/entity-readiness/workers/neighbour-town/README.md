# Neighbour town (Milltown) — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial (identity, donation eligibility and reputation are live; the 2.5 km distance has no hard town-facing consequence). Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`neighbours.json`, `reputation.ts`, donation constants).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; `neighbour-town` (town, 2.5 km south, `DONATION_COUNTERPARTY_KINDS` member); agent discovers it, checks donation eligibility and standing.
- Horizon: 365-day crop year / 1460 phase ticks; second-year paths source-only.
- Evidence: **source-verified** direct reads of current `src/`; runtime **not re-probed**; prior reports **historical**/**committed-artifact** leads only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-1-identity-and-catalog.md` | Fully functional |
| 2 Discovery and interaction | `stage-2-discovery-and-interaction.md` | Mostly functional |
| 3 Standing and effect | `stage-3-standing-and-effect.md` | Mostly functional |
| 4 Spatial and setback interaction | `stage-4-spatial-and-setback.md` | Partially functional |
| 5 Reputation consequences | `stage-5-reputation-consequences.md` | Mostly functional |
| 6 Observation and alerts | `stage-6-observation-and-alerts.md` | Mostly functional |
| 7 Failure modes and recovery | `stage-7-failure-modes-and-recovery.md` | Partially functional |
| 8 Profit, invariants, repeatability | `stage-8-profit-invariants-repeatability.md` | Not verifiable (source-only) |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| NB-01 | Medium | Generic `trade_with_neighbour` accepts non-commercial neighbour kinds (town is cash-tradeable) |
| TO-01 | Medium | Town donation eligibility is kind-based; persisted 2.5 km distance has no hard town-facing gate |
| NB-02 | Low | Town drift exposure is unconditional (distance only weights continuous risk) |
| NB-03 | Low | NAV prices neighbour standing but donated points undisclosed / NAV claim misleading |

## Now-fixed items

None. All four still reproduce against current source. See `findings-and-fixes.md` and `verification.md`.
