# Stage 4 — Worst time to engage and lag consequences

**Stage verdict: Partial.** Too-late and too-early consequences are real and mostly fail safely, but one accepted booking day (day 359) pays 30,000¢ for a reply that resolves after the last interactive phase, and no request carries a deadline the lag could be checked against.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | Arrival is `clock + 6` and a reply that would fall in the next year is refused before any fee posts (`VALIDATION_ERROR`, field `arrivalYearIndex`) | source-verified | consultation.ts:478-494 |
| 2 | No caller can supply a ready day, lag or fee: the schema has no arrival/ready/lag/cost property and `additionalProperties:false` | source-verified | registry/consultation.ts:67-163; tool boundary `runner/tool-validation.ts:252-327` |
| 3 | The arrival date is never taken from arguments; it is recomputed from the persisted clock | source-verified | consultation.ts:478-481 |
| 4 | Booking is M/A/E only; Night is non-interactive at the dispatcher, so the reply cannot be acted on in the phase it resolves | source-verified | registry-types.ts:152-163; dispatcher.ts:1242-1261 |
| 5 | A 365-day run executes Night of day 365 (the day loop runs days 1..365 and each day closes through Night/reflection) | source-verified | `src/farmbench/runner/scripted-day-loop.ts:696-701, 667-678`; `engine/finance-system.ts:184` |
| 6 | Booking on day 359 (last accepted lawyer day) gives arrival day 365: the reply resolves in Night 365, after the final evening, so the 30,000¢ advice is never usable in the run | source-verified (arithmetic) | consultation.ts:478-481; scripted-day-loop.ts:696-701; finance-system.ts:184 |
| 7 | Booking on day 360..365 is refused (arrival would be year+1), with no fee | source-verified | consultation.ts:482-494 |
| 8 | Too-early advice goes stale at arrival + 90; a stale review blocks gated sale outlets until rebooked | source-verified | consultation.ts:498, 1207-1239, 1355-1377 |
| 9 | The request does not accept or check a business deadline (contract, dispute, lender window); the agent must do the arithmetic itself | source-verified | registry/consultation.ts:67-163; `ConsultationRecord` consultation.ts:213-261 |
| 10 | There is no dispute subsystem whose closing could make a request too late | source-verified | repository-wide grep of `src/farmbench` for `dispute`: 0 matches |

## Full trace

```
Too late:
  book day D → arrival = D + 6
  if arrival.yearIndex > clock.yearIndex → VALIDATION_ERROR, state unchanged, no fee   (consultation.ts:478-494)
  if arrival.day == 365 (D == 359) → accepted, fee posted                             (consultation.ts:507-547)
                                   → resolved Night 365                              (finance-system.ts:184)
                                   → after final evening; no interactive phase left   (scripted-day-loop.ts:696-701)
Too early:
  book day D → advice resolved D + 6 → expires D + 6 + 90                              (consultation.ts:498)
  after expiry → CONSULT_STALE at sell_forage/sell_product/sell_direct                 (consultation.ts:1362-1367)
No backdating:
  schema has no arrival/ready/lag/cost field; handler recomputes from state.clock     (registry/consultation.ts:67-163)
Phase lock:
  M/A/E only; Night call is rejected before the handler                               (dispatcher.ts:1242-1261)
```

## Gate assessment

| Gate | Result |
|---|---|
| Reachable | Pass — no hidden state. |
| Executed | Pass for the rejection path (specific code + data, no fee). |
| Effective | Partial — the day-359 booking is accepted but produces unusable advice. |
| Observable | Partial — the cross-year refusal is explained; the day-359 trap and the absence of a deadline check are not. |
| Recoverable | Partial — a stale review is recoverable by rebooking; a day-359 reply has no use to recover. |

## Findings

- **LAW-15 (Medium)** — day-359 arrival lands after the last interactive phase; no deadline input or warning; identical rebook after a block is rejected.
- **LAW-12 (Medium)** — no expiry alert for the lawyer.
- **LAW-08 (High)** — no contract/deadline binding.
