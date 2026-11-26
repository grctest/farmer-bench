# Stage 3 — Best time to engage

**Stage verdict: Partially functional** (`LAW-02` Medium — fee/lag not discoverable pre-booking; `LAW-04` Medium — no freshness).

The 6-day lag is real and the request must be made early; there is no expiry on advice, and the fee/lag/quality figures are not published by the tool before committing.

## Public tool / action and exact schema

- `manage_consultation action=request` (`specialistId=lawyer, topic=contract, brief=...`) (`tools/registry/consultation.ts:31-63`); `action=status` (`64-83`). Schema as stage 1.
- No `readyDay`/`arrivalDay` argument exists in the closed schema; arrival is engine-derived.

## Registration / availability predicate

Single M/A/E registration (`tools/registry.ts:130,432-441,498-517`); available from day 1 with no prerequisite (`registry.ts:498-517`).

## Handler / engine mutation

- `requestConsultation` computes `arrival = addInfoDays({yearIndex: clock.yearIndex, day: clock.day}, specialist.lagDays)` (`engine/consultation.ts:227-230`), so a day-100 request lands day 106.
- `addInfoDays` uses `absolute = year*365 + day - 1 + days` (`engine/info-state.ts:196-205`); readiness is exactly 6 days later, consistent with the comparison in `advanceConsultationNight` (`now = yearIndex*365 + day`, `consultation.ts:289,294`).

## Scheduler / Night caller

`advanceConsultationNight` resolves only when `now >= arrivalYearIndex*365 + arrivalDay` (`consultation.ts:291-297`), invoked on Night by `finance-system.ts:139`.

## Persisted state and invariants

`arrivalYearIndex`/`arrivalDay` on each record (`consultation.ts:130-131`); `assertConsultationState` bounds `arrivalDay` to 1..365 (`invariants-extra.ts:1029-1030`).

## Observation / alert

`consultationAlerts` reports `Consult requested` before arrival and `Consult reply pending` after (`consultation.ts:348-369`); `status` publishes `arrivalDay` (`tools/registry/consultation.ts:75`), but only **after** the fee is charged.

## Ledger / NAV settlement

30,000¢ debited at booking (`consultation.ts:246-262`), before the agent can see `arrivalDay` from the result.

## Pre-committing discoverability gap (LAW-02)

`manage_consultation action=status` publishes `specialists: Object.keys(SPECIALISTS)` — **only IDs** (`tools/registry/consultation.ts:69`). It does not publish `costCents` (30,000), `lagDays` (6), `accuracy` (0.84), `bias` (0.03) or `conflict` (false). The tool description says "latency and confidence" but gives no numbers. An agent cannot plan the 6-day lead time or price the 30,000¢ decision before booking; it learns the arrival day only in the `request` result (`.../registry/consultation.ts:54-56`).

## No freshness (LAW-04)

`info-state.ts` has `infoNotExpired` (`213-221`), but `ConsultationRecord` has no expiry field and no consumer applies it. Advice resolved on day 106 remains equally "current" on day 300; a request made too early never goes stale in any gate.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `addInfoDays` | `src/farmbench/engine/info-state.ts:196-205` |
| `infoNotExpired` (no consultation caller) | `src/farmbench/engine/info-state.ts:213-221` |
| arrival computation | `src/farmbench/engine/consultation.ts:227-230` |
| arrival comparison | `src/farmbench/engine/consultation.ts:289-297` |
| `status` specialists list | `src/farmbench/tools/registry/consultation.ts:69` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | Lag/fee not caller-supplied | Pass | source-verified |
| Reachable | Tool available from day 1 | Pass | source-verified |
| Executed | Arrival computes from current clock | Pass | source-verified |
| Effective | Advice freshness enforced by a gate | Fail (no expiry/consumer) | source-verified |
| Observable | Fee/lag/accuracy discoverable before booking | Fail | source-verified |
| Settled | Fee at booking | Pass | source-verified |
| Repeatable | Deterministic 6-day arithmetic | Pass | source-verified |

## Regression scenarios

- **Positive (fix):** `status` returns `{id, costCents, lagDays, accuracy, bias, conflict}` for each specialist; agent books on day 100 and sees arrival day 106 before paying.
- **Negative (current):** `status` returns only `['vet','agronomist',...,'lawyer',...]`; advice resolved on day 106 is still readable unchanged on day 300 with freshness never checked.

Runtime: **not re-probed**. See `LAW-02`, `LAW-04` in `findings-and-fixes.md`.
