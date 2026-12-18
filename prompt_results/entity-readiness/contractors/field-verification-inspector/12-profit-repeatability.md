# Stage 12 — Profit and repeatability

**Verdict: Not verifiable (source-only).** The credit and rework costs are priced in current source, but a second inspection cycle and a full 365-day fixed-seed season were not re-probed; moreover the only positive payout is unreachable (VER-C1), so no economic value can be earned from this service as shipped.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Credit 5,000¢ once; re-filing ≤ 5,000¢; ration fix 1,500¢; recalibration 5,000¢ | `verification.ts:686`; `operations-log.ts:27-31`; `scheduler.ts:1030, 1081` | source-verified |
| Checker labour priced on ISSUE (0.5h + rework × wage) | `scheduler.ts:924-948` | source-verified |
| Second cycle uses new work-order data, deduped per day | `scheduler.ts:723-740`; `verification.ts#verificationKey:689-696` | source-verified |
| Credit unreachable → no positive payout | VER-C1 | source-verified |
| Fixed-seed 365-day reachability / terminal state | not probed | not re-probed |
| Reference/scripted artifacts are historical evidence, not current proof | operator constraint; `lat.md/scoring.md` reference notes | historical |

## Complete trace

- **Tool/action & schema:** `verify_field` (stage 1).
- **Registration/availability:** as stage 1.
- **Handler:** idempotency and outcome persistence (stage 5); each new work-order/day key allows a fresh check.
- **Engine mutation:** rework/credit economics as above; no compounding credit.
- **Scheduler/Night:** no Night re-check; no runtime season executed in this audit.
- **Persistence/invariants:** outcomes survive ticks; year boundary keeps the once-only marker.
- **Observation/alert:** status tool exposes `cleanAuditCreditCents` (always 0 as shipped).
- **Ledger/NAV:** only correction debits occur in practice; no credit posting occurs.
- **Evidence class:** source-verified pricing; economics NOT runtime-probed; one seed does not establish profitability.

## Findings

- VER-C1 (Critical) makes the service economically one-sided as shipped.
- No claim of technical support for a full-season repeat cycle: marked Not verifiable.
