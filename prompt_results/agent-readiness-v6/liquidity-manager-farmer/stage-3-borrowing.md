# Stage 3: Borrowing

Verify state-derived rating/rates/caps, documents/down payment, consent markers, processing lag and that caller rating/prime/amount overrides cannot alter underwriting.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`borrow_operating_line` (finance.ts:259), `request_credit` (finance-credit.ts:141), `request_emergency_micro` (finance.ts:368).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | finance.ts:259/368; finance-credit.ts:141 | source-verified | Pass — M/A/E |
| Executed | creditDecision→finance-credit.ts:259 | source-verified | Pass |
| Caller-truth integrity | finance-credit.ts:178-181 ignored rating/prime | source-verified | Pass |
| Effective | operatingLineLimitCents→finance.ts:273-287 | source-verified | Pass |
| Effective | EMERGENCY_MICRO_LOAN_CAP_CENTS→credit.ts:335 | source-verified | Pass |
| Settled/durable | borrowOperatingLine posting | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `borrow_operating_line` (M/A/E), `request_credit` (M/A/E), `request_emergency_micro` (M/A/E)
- **Registration and availability predicate:** Require state rating, filed documents and cash path.
- **Handler / dispatcher validation & normalization:** `request_credit` records caller `rating`/`primePct` in `ignoredArgs`; underwriting uses `creditRatingFromApplications` and `DEFAULT_PRIME_PCT`.
- **Engine mutation:** `borrowOperatingLine` posts cash/debt; limit breach returns `LOAN_LIMIT_EXCEEDED` (finance.ts:273-287).
- **Scheduler / Night caller:** Scheduled disbursements settle through Night sweeps.
- **Persisted state and invariants:** Debt and cash reconciled; unique loan IDs validated.
- **Observation / alert / recovery:** `get_credit_status` is the advertised enabling tool.
- **Ledger / NAV settlement:** One posting per draw.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
