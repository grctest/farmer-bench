# Stage 4 — Worst time to engage and lag consequences

**Stage verdict: Partially functional** (no lag-bypass defect; phase lock and backdating are sound; consequence of lateness is unmodelled because no gate consumes the reply — `LAW-01`).

A request inside the last six days before a deadline resolves after that deadline, but no deadline logic reads the reply, so "too late" has no priced consequence beyond the sunk fee.

## Public tool / action and exact schema

- `manage_consultation action=request` (`tools/registry/consultation.ts:31-63`); no `arrivalDay`/`readyDay` field in the exported schema (`input-schema-fallbacks.json` entry: `action, specialistId, specialist_id, topic, subject, brief, question`).

## Registration / availability predicate

Single M/A/E entry. At Night (phase `night`) mutations are rejected with `PHASE_NOT_ALLOWED` by `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:881+`, per `lat.md/simulation.md:11`); `manage_consultation` declares phase `M/A/E` (`tools/registry/consultation.ts:24`), so booking cannot be forced at Night.

## Handler / engine mutation

- Arrival is always `addInfoDays(current clock, 6)` (`consultation.ts:227-230`); a caller cannot supply a ready day.
- `advanceConsultationNight` will not resolve before `now >= arrivalYearIndex*365 + arrivalDay` (`consultation.ts:293-295`), so the 6-day lag cannot be shortened.
- `requestConsultation` uses `state.clock`, never a caller clock; a late request cannot be backdated (`consultation.ts:239-242`).

## Scheduler / Night caller

`finance-system.ts:139` runs on `clock.phase === 'night'` only (`finance-system.ts:94-98`), once per Night across the canonical tick order (`tick.ts:26-43`).

## Persisted state and invariants

`requestedYearIndex/requestedDay/arrivalYearIndex/arrivalDay` persisted (`consultation.ts:128-131`); bounded by `assertConsultationState` (`invariants-extra.ts:1027-1030`).

## Observation / alert

The alert escalates from `low` to `medium` once arrival has passed (`consultation.ts:354-367`), so an agent can see a reply is overdue. No deadline-miss alert exists because no contract/deadline field reads the consult.

## Ledger / NAV settlement

Fee debits immediately at request (`consultation.ts:246-262`); a too-late engagement still costs 30,000¢ with no refund (stage 8).

## Exact source symbols

| Symbol | File:line |
|---|---|
| `requestConsultation` clock use | `src/farmbench/engine/consultation.ts:227-245` |
| `advanceConsultationNight` arrival guard | `src/farmbench/engine/consultation.ts:291-297` |
| `addInfoDays` | `src/farmbench/engine/info-state.ts:196-205` |
| `createFinanceSystem` phase gate / call | `src/farmbench/engine/finance-system.ts:94-98,139` |
| `PHASE_NOT_ALLOWED` boundary | `src/farmbench/runner/dispatcher.ts:881+` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | No caller-supplied ready day in schema | Pass | source-verified |
| Reachable | Phase lock rejects Night booking; M/A/E open | Pass | source-verified |
| Executed | Night genuinely advances and resolves | Pass | source-verified |
| Effective | Late/early advice changes a deadline outcome | Fail (no consumer) | source-verified |
| Observable | Pending/ready alert escalation | Pass | source-verified |
| Settled | Fee sunk even when too late | Pass | source-verified |
| Repeatable | Deterministic absolute-day arithmetic | Pass | source-verified |

## Regression scenarios

- **Positive (guard):** a `manage_consultation action=request` invoked with an extra `arrivalDay=1` is ignored/validated away; the record still arrives 6 days later. Night call only resolves on/after that day.
- **Negative (guard):** a Night-phase request returns `PHASE_NOT_ALLOWED` with cash unchanged; a request on day 360 of year 0 resolves in year 1, not early.

Runtime: **not re-probed**. See `LAW-01` in `findings-and-fixes.md`.
