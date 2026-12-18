# Stage 4 — Worst time to engage and lag consequences

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 4.1 | A request in the last days of the year can be accepted or refused based on the arrival year; arrival is `addInfoDays(requestDay, 5)` | source-verified | `consultation.ts#requestConsultation` (478–494); `info-state.ts#addInfoDays` (320–329) |
| 4.2 | A request whose arrival crosses the year boundary is refused (`VALIDATION_ERROR`, reason `reply would fall outside the 365-day run horizon`) | source-verified | `#requestConsultation` (482–494) |
| 4.3 | The refusal's structured reason and `arrivalYearIndex` are dropped by the registry; the agent sees only `{specialistId}` | source-verified | `registry/consultation.ts` request failure branch (205–209) |
| 4.4 | No caller-supplied completion/arrival day exists in the schema; the handler always uses `state.clock` | source-verified | inputSchema properties (67–163); handler (183–190) |
| 4.5 | A request cannot be made at Night, and the reply clock cannot be advanced by a tool | source-verified | `phase:'M/A/E'`; `trade` phase check `dispatcher.ts#invokeToolCore` (1242–1262); no `advanceConsultationNight` registry entry |
| 4.6 | Sleeping exactly `lagDays` days wakes on the arrival morning, before the Night resolution | source-verified | `phase-advance.ts#advanceSleepDays` (287–372); `advanceConsultationNight` gate (607–611) |
| 4.7 | A request on day 26–30 is accepted but its reply is first actable after the day-30 window closes | source-verified | as 3.3–3.4, 3.1 |
| 4.8 | Early advice stays usable by the lender gate indefinitely within retention | source-verified | `#resolveProjectionArtifact` (1711–1732) |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=request`; no argument can set a day, arrival, completion or backdate.
- **Registration and availability predicate.** `observe` / `M/A/E`; Night is locked for non-read tools.
- **Handler.** `registry/consultation.ts` (174–210) → `requestConsultation` (367–586).
- **Engine mutation.** Rejection returns the same state; success books the record and fee.
- **Scheduler/Night caller.** `finance-system.ts` line 184; `advanceSleepDays` runs every simulated Night during a sleep.
- **Persisted state and invariants.** `requestedYearIndex/requestedDay` and `arrivalYearIndex/arrivalDay` (513–516); `assertConsultationState` bounds both to day 1–365.
- **Observation/alert.** Pending card shows `reply day <arrivalDay>`; on arrival morning it shows `reply pending` even though nothing resolved yet.
- **Ledger/NAV settlement.** A too-late request that is refused posts nothing (state unchanged); an accepted but window-missing request still pays the fee.
- **Exact source symbols.** `requestConsultation`, `addInfoDays`, `advanceConsultationNight`, `advanceSleepDays`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Guard paths: partial.** The year-boundary guard is real and non-destructive, but its reason is not surfaced (ACC-M6). The lag is real and cannot be bypassed by caller input. The "too early is stale" consequence is not enforced (ACC-H2), and the arrival day is one day optimistic for planning (ACC-M3).

## Worst cases (source-derived)

1. **Request day 361–365:** refused; no fee. The agent is told only `VALIDATION_ERROR` + `specialistId`.
2. **Request day 26–30:** accepted and charged; the reply cannot be filed in the day-1–30 window.
3. **Request day 360:** arrival day 365; resolves in the final Night and is actable only in the next year (or not at all if the attempt ends at day 365).
4. **Request day 1 and sleep 5 days:** wake on day 6 with no reply; the reply is ready on day 7 (ACC-M3).

## Findings

- [ACC-M6](findings-and-fixes.md#acc-m6) (dropped rejection detail).
- [ACC-M3](findings-and-fixes.md#acc-m3) (arrival vs actable day).
- [ACC-H2](findings-and-fixes.md#acc-h2) (no staleness consequence for early advice).
