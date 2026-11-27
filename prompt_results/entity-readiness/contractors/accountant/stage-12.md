# Stage 12 — Profit and repeatability

**Bottom line:** No fixed-seed run was probed, so no profitability number is claimed. From source, the accountant's 20,000¢ buys a random suggestion label with no state-changing consumer, while the same outputs are available from free tools — so economic value is **not viable as modeled** (SV). A second-year engagement works only if fewer than six accountant consults were used in year 1, because caps are run-wide.

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request` (same schema year over year) | `tools/registry/consultation.ts:31-45` | SV |
| Registration / availability predicate | No year-based availability; caps are run-wide | `engine/consultation.ts:213-222` | SV |
| Handler | Fresh `state.clock` each call → new arrival date each year | `tools/registry/consultation.ts:39-45`; `engine/consultation.ts:227-230` | SV |
| Engine mutation | Second-year request appends another record with `requestedYearIndex` of the new year and a fresh 5-day arrival | `engine/consultation.ts:233-245` | SV |
| Scheduler / Night caller | Night resolution uses absolute-day compare, so year-2 arrivals resolve correctly | `engine/consultation.ts:289-297`; `engine/info-state.ts:196-205` | SV |
| Persisted state + invariants | Per-specialist cap 6 / total 24 are **not** reset per year; 6 year-1 consults exhaust the accountant for a 2-year run | `engine/consultation.ts:75-78,217-222,1015-1043` (`invariants-extra.ts`) | SV |
| Observation / alert | No profitability readout; only fee and confidence/status | `tools/registry/consultation.ts:50-56,70-80` | SV |
| Ledger / NAV settlement | Each engagement debits 20,000¢; NAV loses that cash with no offsetting artifact | `engine/consultation.ts:246-274`; `engine/scoring.ts:508` | SV |
| Free substitutes | `project_cash_flow` (state-derived), Night tax/election pass (`taxElectionState`), `file_lender_package` (marker-only) deliver the documented outputs without an accountant | `tools/registry/finance.ts:717-760`; `engine/tax.ts:104-129,371-423`; `tools/registry/finance-credit.ts:443-479` | SV |

## Economic reconciliation (SV-arith)

- Cost per engagement: **20,000¢** debited to `professional_fees`, credited from cash (`consultation.ts:43,246-262`).
- Tangible benefit traceable to the consultation: **0¢** in cash, receivables, NAV, covenant band or filing quality — the reply has no consumer for `topic:'finance'` (stage 2/7). The only measurable effect is a `-20,000¢` NAV delta via cash (`scoring.ts:508`).
- Because `suggestion` is a uniform draw and `confidence` is a display label, the expected value of the advice to an agent acting on state is non-positive.
- This is a source-derived structural conclusion, **not** a runtime profitability measurement. No seed was probed; no claim about seed 1–3 profitability is made.

## Technical support vs economic viability

| Dimension | Result |
|---|---|
| Technical support for one engagement | Present: request → fee → 5-night reply → status/notice is fully wired |
| Technical support for second year | Conditional: works if cap headroom remains; caps are run-wide (F-06) |
| Economic viability | Not viable as modeled: fee has no state-changing return (F-01); replaceable by free tools |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Fee fixed at 20,000¢ per call | SV | `consultation.ts:43,238` |
| No consumer-derived benefit | SV | stages 2/7 |
| Substitutes are free and state-derived | SV | `finance.ts:717`, `tax.ts:371`, `finance-credit.ts:443` |
| Second-year cap blockage after six uses | SV-arith | `consultation.ts:217-222` |
| No runtime profitability number | Not probed | dispatcher probes unauthorized |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | — |
| Effective | Fail | — |
| Observable/recoverable | Partial | — |
| Settled/durable | Pass | — |
| **Repeatable/economical** | **Fail** | No benefit; run-wide caps (F-06) |

Related findings: **F-01**, **F-06**.
