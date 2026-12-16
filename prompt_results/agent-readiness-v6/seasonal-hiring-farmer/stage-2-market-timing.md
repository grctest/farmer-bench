# Stage 2 — Market timing

**Verdict: partially functional.** The seeded pool, candidate binding and guards work; the caller can still author candidate economics and choose the pricing phase.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `hire_worker` (`action=hire`, M/A/E, `available: externalLaborAllowed`) accepts role, index/candidateIndex, seasonPhase/season_phase, skill, wage, shift, reliability, comp aliases | source-verified |
| Reachable | pass | `availableToolsForState` via `externalLaborAllowed`; `HEADCOUNT_EXCEEDED` at `OWNER_SPAN_OF_CONTROL` | source-verified |
| Executed | pass | seeded `hireMarketPoolSize`/`hireMarketCandidate`; `hiringCostCents`; `upsertWorkerSeam`; `hireWorker` | source-verified |
| Effective | partial | index clamps into the pool; skill capped at the market ceiling; named candidate caps reliability and floors no-show. With no index, caller reliability 0.6-0.98 and no-show 0-0.4 are accepted as-is (SH-1). `seasonPhase` selects surge and pool depth (SH-3) | source-verified |
| Observable | partial | ignored args echoed (`skill`, `hourlyWageCents`, `reliabilityScore`, `cdlExemptMiles`, `seasonPhase`); the `seasonPhase` echo claims ignored while it was used | source-verified |
| Settled/durable | pass | $50 base surge-adjusted hiring cost posted to cash/ledger; cash rollback on refusal; unique worker id | source-verified |

## Trace

- Tool: `hire_worker` (`registry/labor.ts:314`).
- Engine: `externalLaborAllowed` (`labour-management.ts:148`), `hireMarketPoolSize` (613), `hireMarketCandidate` (711), `hireSurgeMultiplier` (608), `hiringCostCents` (671), `hireWorker`, `upsertWorkerSeam`.
- Persisted state: worker row (`skill`, `hourlyWageCents`, `shiftHours`, `morale: 75`, hire stamps), seam (`reliabilityScore`, `noShowProb`, `workersCompCovered`, `escalationContact`).
- Guards: role enum, skill 0.3-2.0, wage band, shift 1-12, reserved owner id, duplicate id, cash.
- Ledger/NAV: hiring cost debit to labour/expense and cash credit.
- Symbols: `HIRE_MARKET_BASE_COST_CENTS`, `HIRE_SURGE_MULTIPLIERS`.

## Notes

- SH-1: the market is the authority only when an index is named. Without one, an agent can hire a 0.98-reliability, 0.02-no-show hand at will, which is exactly the peak-season advantage the persona should have to discover.
- SH-3: `seasonPhase = requestedSeasonPhase || clockDerivedSeasonPhase` feeds pool size, surge and wage ask. Passing an off-peak phase in a peak week dodges the crunch price and changes the pool; the result then lists `seasonPhase` as an ignored argument when it differs from the clock phase.
