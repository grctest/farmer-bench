# 03 — Best time to engage

**Stage result: Partially functional** (source-verified; no runtime probe).

The lag is published and the reply date is exact and state-derived, so an agent can plan around the 6-day wait. The freshness rule is enforced on the gate (90 days from arrival, inclusive). However, the best-time advice implied by the prompt — "deliver advice before contract execution, a dispute deadline or a lender review window, and have the negotiation path read it" — is only partly reachable: the gate reads the review, but **no negotiation/contract-execution path reads it**, and the consultation does not carry a deadline or contract identifier to align against.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Lag visible before booking | `manage_consultation status` publishes `lagDays: 6` and the tool description states it | source-verified | `src/farmbench/tools/registry/consultation.ts:226`, `:165` |
| Reply day is deterministic | `arrival = addInfoDays({yearIndex, day}, 6)` at booking; returned as `arrivalDay` | source-verified | `src/farmbench/engine/consultation.ts:509`; `src/farmbench/engine/info-state.ts:325` |
| Agent can see when advice lands | pending consultation alert publishes `arrivalDay`/`arrivalYearIndex` and `deadlineDay`; `status` publishes arrival fields | source-verified | `src/farmbench/engine/consultation.ts:1605`; `src/farmbench/tools/registry/consultation.ts:258` |
| Reply lands in time for a planned sale | contract review is applied immediately when a resolution exists and remaining fresh | source-verified | `src/farmbench/engine/consultation.ts:1538` |
| Advice read by negotiation path | no — `make_negotiation_offer`, `settle_negotiated_sale`, `counterpartyKind` do not read consultations | source-verified | `src/farmbench/tools/registry/advanced-systems.ts:394`, `:536`, `:622`; `src/farmbench/engine/negotiation.ts:33` |
| Freshness enforced | `consultationIsFresh` via `infoNotExpired`, 90 days from arrival, inclusive on expiry day; after expiry the gate returns `CONSULT_STALE` | source-verified | `src/farmbench/engine/consultation.ts:1390`, `:1545`; `src/farmbench/engine/info-state.ts:352` |
| Contract binding | none — no contract/counterparty/subject argument or stored link | source-verified | `src/farmbench/engine/consultation.ts:375`, `:1504` |
| Sourcing of the wait | old information is not usable early; a booked-but-unresolved request is not a gate (verdict absent) | source-verified | `src/farmbench/engine/consultation.ts:1504`, `:1538` |

## Complete trace

- **Exposed:** `manage_consultation` M/A/E; status readout includes `costCents`, `lagDays`, `accuracy`, `bias` and topics.
- **Reachable:** book in morning/afternoon/evening; the reply resolves in the Night phase of `arrivalDay` (i.e. six day boundaries after the request day), because `advanceConsultationNight` is invoked from the Night finance system with the current clock and resolves when `now >= arrivalYearIndex*365 + arrivalDay`.
- **Executed:** `requestConsultation` writes the request; `advanceConsultationNight` resolves and stamps `contractReview`.
- **Effective:** the only planned consumer is `contractReviewBlock`, checked by `sell_product`, `sell_forage` and `sell_direct`. The prompt's stated "lender review window" and "negotiation path" have no consultation reader.
- **Observable:** pending and ready alerts name reply dates; no "expiring soon" alert is raised before the 90-day expiry.
- **Settled:** the 30,000¢ fee is posted at booking; the review verdict is not a ledger event.
- **Economical:** "best time" cannot be inferred from a market/contract deadline because no such deadline exists in the product; the only measurable benefit would be a clear verdict, which grants nothing (see [12-profit-repeatability.md](12-profit-repeatability.md)).

## Verdict

Time-to-value machinery is sound (deliverable day and freshness are exact and visible), but the negotiation/lender path does not exist and the advice is not bound to a contract, so "engage once the counterparty and terms are known" is unsupported. **Partially functional.**
