# Neighbour creek (Cedar Creek) — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial (identity and reputation are live; water setback is advisory, not a hard neighbour-id gate). Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`neighbours.json`, `reputation.ts`, water/manure setback constants).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; `neighbour-creek` (water body, 0.4 km south, `water_body:true`); agent discovers it, checks drift/setback and standing.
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
| NB-01 | Medium | Generic `trade_with_neighbour` accepts non-commercial neighbour kinds (creek is cash-tradeable) |
| CR-01 | Medium | No live setback tool resolves `neighbour-creek` by id; 0.4 km only weights advisory risk |
| NB-02 | Low | Water-body drift exposure is unconditional (distance only weights continuous risk) |
| NB-03 | Low | NAV prices neighbour standing but donated points undisclosed / NAV claim misleading |

## Now-fixed items

None. All four still reproduce against current source. See `findings-and-fixes.md` and `verification.md`.
