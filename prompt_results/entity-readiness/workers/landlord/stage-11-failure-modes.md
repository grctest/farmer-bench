# Stage 11 — Failure modes

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Missed notice rolls forward | `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay; src/farmbench/engine/lease-engine.ts:1242-1247` | source-verified |
| Offer `EXPIRED` | `src/farmbench/engine/negotiation.ts:380-385` | source-verified |
| Clawback guards | `src/farmbench/engine/lease-engine.ts:1306-1319` | source-verified |
| Rent renegotiation unavailable guards | `src/farmbench/engine/lease-engine.ts:1462-1473` | source-verified |

## Complete trace

- Missing key: falls back to generic `landlord` and neutral 50; no forged id accepted for buyer-profile sessions.
- Missed renewal: notice status and roll-forward persist; a second lease on the same field is rejected.
- Failed negotiation at expiry: status expired, no cash/rent mutation; recovery is a new session (LD-04).
- Repeated renegotiation decisions return `ALREADY_DECIDED`/`UNKNOWN_REQUEST`.

## §3 specific checks

- Guard paths are source-present and non-destructive.
- An unpayable rent call or zero-cash clawback can leave an unposted obligation (LD-03).

## Findings raised here

- LD-03 (Medium)
- LD-04 (Medium)
