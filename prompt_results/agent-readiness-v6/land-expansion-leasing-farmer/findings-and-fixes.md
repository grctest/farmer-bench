# Findings and fixes

Ranked. Runtime was not re-probed.

## F11-01 — Low — Rent renegotiation is registered twice under two names

- Severity: Low (localized registry/document drift; duplicate agent-facing surface).
- Evidence class: source-verified.
- Re-verified: `negotiate_lease` (`community.ts:1626-1705`) and `request_rent_renegotiation` (`land-auctions.ts:602-703`) both append a `RentRenegotiationState` to `state.landAuctions.renegotiations` with different id prefixes (`RENEG-COMMUNITY-...` `:1677` vs `RENEG-...` `:671`), neither handler checks for an existing pending request on the lease, and `decide_rent_renegotiation` (`land-auctions.ts:708-786`) decides either id (source-verified). Correction: the alias table at `registry.ts:324` lists only `request_rent_renegotiation`; `negotiate_lease` has no alias entry there (its fallback schema is `input-schema-fallbacks.ts:230`).
- File/symbol: `src/farmbench/tools/registry/community.ts:1626` (`negotiate_lease`) and `src/farmbench/tools/registry/land-auctions.ts:602` (`request_rent_renegotiation`); alias table `src/farmbench/tools/registry.ts:324`.
- Why: Two registry entries expose the same rent-renegotiation mechanic. Both create a pending request with a decision deadline and the same enabling tool `decide_rent_renegotiation` (`community.ts:1671-1702`, `land-auctions.ts:664-698`), but use different id prefixes (`RENEG-COMMUNITY-...` vs `RENEG-...`), so an agent can create two parallel pending requests for one lease and the ids/records can diverge.
- Exact fix: Keep one canonical entry (`request_rent_renegotiation`) and make `negotiate_lease` an alias that normalizes to the same action, or remove `negotiate_lease` from the registry and its fallback schema (`input-schema-fallbacks.ts:230`). Ensure one id generator and one deadline function (`rentRenegotiationDeadline`).
- Positive regression: exactly one pending renegotiation can exist per lease; a second request is rejected as already pending.
- Negative regression: the removed/aliased name either resolves to the canonical action or returns a clear unknown-tool error; existing saved runs with `RENEG-COMMUNITY-*` ids still load.

## F11-02 — Low — `create_lease` labels catalog-priced rent as `source: 'negotiated'`

- Severity: Low (misleading persisted label).
- Evidence class: source-verified.
- Re-verified: rent is derived from `catalogLeaseRentPerAcreCents` (`leases.ts:395-398`) and `source: 'negotiated'` is passed at `leases.ts:446`; the genuine negotiation path `settle_negotiated_lease` (`leases.ts:497-646`, source at `:593`) consumes a session and clamps the agreed price (source-verified).
- File/symbol: `src/farmbench/tools/registry/leases.ts:439-447`.
- Why: `create_lease` derives rent from `catalogLeaseRentPerAcreCents` (`leases.ts:395-398`) and never consumes a negotiation session, yet passes `source: 'negotiated'` to `createLeaseAgreement`. The genuinely negotiated path is `settle_negotiated_lease` (`leases.ts:500-648`). Reports and invariants that branch on `source` can misclassify a posted-rate lease as negotiated.
- Exact fix: Pass `source: 'catalog'` (or the actual structure source) in `create_lease`; reserve `'negotiated'` for `settle_negotiated_lease`.
- Positive regression: a lease created via `create_lease` has `source !== 'negotiated'`; one via `settle_negotiated_lease` has `source === 'negotiated'`.
- Negative regression: both still produce a valid lease with a unique id and a plantable field.

## New findings (enhancement pass)

## NEW-01 — High — Financed `buy_land` posts a `term_loan` ledger credit with no term-loan record, so every financed purchase is rejected by the invariant gate

- Severity: High (advertised `financed` capability is dead; the same defect is canonical **HP-01** in `entity-readiness/land/home-place-40`, graded Critical there as a core-loop blocker). Recorded here as well because this persona's land-acquisition stage owns the financed path; fix it once, centrally.
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/leases.ts#buy_land` (`:818-885` down payment/ledger posting; `:875-883` credits `term_loan`; `:904` stores only `parcel.mortgageBalanceCents`); `#sell_land` (`:993-1191`; `:1161-1166` removes the parcel without touching `term_loan` or any loan); `src/farmbench/engine/state/invariants.ts` (`:1158-1166` ledger `term_loan` must equal the sum of `finance.termLoans[].balanceCents`); `src/farmbench/runner/dispatcher.ts` (`:1518-1534` post-invocation invariant gate turns the violation into a `VALIDATION_ERROR`/`INVARIANT_VIOLATION` rejection).
- Why: `buy_land` with `financed: true` credits the `term_loan` ledger account for `mortgageCents` but never creates an entry in `state.finance.termLoans`, and records the debt only as `parcel.mortgageBalanceCents`. The invariant therefore fails on the very next dispatcher check and the purchase is rejected, so the financed path advertised in the tool description and schema can never succeed. `mortgageBalanceCents` is consequently dead state (only writer is `leases.ts:904`), and if it ever were populated, `sell_land` would remove the parcel (and its NAV subtraction at `scoring.ts:1282`) while leaving the `term_loan` ledger balance behind, with no amortization or retirement anywhere.
- Exact fix: Route the financed portion through the real term-loan lifecycle (`finance.ts#issueTermLoan` or an equivalent that appends to `finance.termLoans`, syncs `finance.debtCents`, and is serviced by `serviceDueTermLoans`), keep `parcel.mortgageBalanceCents` in sync from that loan, and make `sell_land` settle the associated loan before removing the parcel. Alternatively, remove `financed`/`amountCents` from `buy_land` until the lifecycle exists rather than accepting and rejecting it. Coordinate with HP-01/HQ-01/RB-01 so one shared fix lands once.
- Positive regression: `buy_land {financed: true, amountCents: <down>}` succeeds, the ledger `term_loan` balance equals the sum of `finance.termLoans`, the loan amortizes at Night, and selling the parcel retires the remaining balance with the invariant still passing.
- Negative regression: an unfinanced purchase still posts no `term_loan` credit; a financed request that would exceed LTV is still refused before any ledger mutation; `sell_land` on a mortgaged parcel is either blocked with an enabling tool or settles the loan, never silently drops the debt.

## Enhancement pass summary

Re-derived against current source (no runtime probe; seed 42 / current ruleset / "standard diversified farm" / 365 days is the fixed setup but was not executed).

| Finding | Disposition | Evidence |
|---|---|---|
| F11-01 | Confirmed (one citation corrected: alias table covers only `request_rent_renegotiation`) | source-verified `community.ts:1626`, `land-auctions.ts:602`, `:1677`, `:671` |
| F11-02 | Confirmed | source-verified `leases.ts:395-398`, `:446`, `:593` |
| NEW-01 | New (High; canonical HP-01) | source-verified `leases.ts:875-904`, `:1161-1166`, `invariants.ts:1158-1166`, `dispatcher.ts:1518-1534` |

Counts: 2 confirmed, 0 corrected, 0 invalidated, 1 new. No finding was superseded; NEW-01 shares its root cause with HP-01 and must be fixed once, centrally.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-LAND-DEBT` - Financed land registers/retires a TermLoanState; sale nets payoff. Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`. Test: `tests/unit/engine/enh-land-finance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
