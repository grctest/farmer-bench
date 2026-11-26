# Stage 11 — Standing and reputation

**Bottom line:** The four bands STRONG/STABLE/WATCH/RESTRICTED are derived from real events (open breaches, package completeness, credit rating) and are observable in `get_lender_status`, but no engine or tool consumes the band: it never changes limits, spreads, fees, guarantee coverage or sale eligibility. Rating events (returned payment) do change real underwriting; the band itself is cosmetic. **Partially functional as an observation; not functional as an economic signal.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `get_lender_status(whatIf, rating, openBreaches, filedDocuments, …)`; `record_returned_payment(supplierId)`; `record_credit_denial(product)` | `finance.ts:875-1006`; `finance-credit.ts:802-875,485-521` | SV |
| Registration / availability predicate | Read tool phase `*`; mutation tools M/A/E with no standing predicate | `finance.ts:877-881`; `finance-credit.ts:802-805` | SV |
| Handler | `lenderReadoutExtras` normalises rating to A–D, then `lenderStandingBand`; `whatIf` caller values affect only the response | `lender.ts:936-971`; `finance.ts:913-974` | SV |
| Engine mutation | Returned payment downgrades `credit_rating:*` and adds a supplier hold; denial writes only an unverified claim marker | `finance-credit.ts:826-839,491-514` | SV |
| Scheduler / Night caller | Rating is read by `interestAccrualNight` and by `request_credit` underwriting; standing band is never read by either | `lending-night.ts:63-74`; `finance-credit.ts:145,210-238`; grep of `lenderStandingBand` callers | SV |
| Persisted state + invariants | Rating/hold markers persist in `programsState`; no persisted standing-band field exists | `finance-credit.ts:833-839`; `lender.ts:849-865` | SV |
| Observation / alert | Band and rating returned in status; `COVENANT_*`/`RETURNED_PAYMENT` notices have enabling tools | `finance.ts:989-990`; `observe-alerts.ts:1510-1534` | SV |
| Ledger / NAV settlement | No band-driven price or fee; a letter/denial has no live standing effect (`record_credit_denial` is provenance-only and faults) | `finance-credit.ts:491-521`; `lender.ts:849-865` | SV |
| Band transitions | RESTRICTED if any open breach; WATCH if package incomplete; STRONG for A/B with complete package and no breaches; STABLE otherwise | `lender.ts:853-865` | SV-arith |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Bands respond to package/breach/rating | SV | `lender.ts:853-865` |
| Bands move price/terms | **Fails** | No consumer outside `lenderReadoutExtras` (FL-09) |
| Denial/letter has live standing effect | **Fails** | `record_credit_denial` writes an unverified marker and returns `ADVISORY_ONLY` (FL-01) |
| Returned payment changes real underwriting | SV | `finance-credit.ts:826-839`; `creditRatingFromApplications` |
| No cosmetic band drifts from real state | SV | Band is recomputed from current markers on every status call |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Status computes band |
| Effective | Fail | Band never prices anything (FL-09) |
| Observable/recoverable | Pass | Band visible |
| Settled/durable | Pass | No band state to desync |
| Repeatable/economical | Fail | Reputation strategy has no economic payoff |

Related findings: **FL-01**, **FL-09**.
