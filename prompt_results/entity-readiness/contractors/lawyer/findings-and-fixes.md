# Findings and fixes — Lawyer

Source-first audit of 2026-11-27. Severity rubric: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 5 | S-01, S-02, S-03, S-04, LAW-05 |
| Low | 0 | — |

## S-01 — `request_consultation` is documented/named but is only an alias, not a first-class provider-visible schema entry (Medium)

**Evidence:** `src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31` maps `request_consultation → manage_consultation`; `src/farmbench/tools/registry.ts#findTool:673-676` resolves it, but `providerVisibleTools`/`exportToolSchemas` (`:735-738,801-860`) only expose `manage_consultation`.

**Fix (exact file/symbol):** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` — register the documented name as a provider-visible entry (or update the docs/prompt to the canonical `manage_consultation action=request`).

**Positive regression scenario:** A provider that lists schemas sees the documented `request_consultation` name.

**Negative regression scenario:** A provider that lists schemas cannot find the documented name and must discover the alias.

## S-02 — Booking standing is granted at request time but never reversed on cancellation (Medium)

**Evidence:** `requestConsultation` calls `adjustReputation(..., +1, "consultation booked", ...)` for standing-tracked specialists (`consultation.ts:466-498`); `cancelConsultation` (`:1300-1355`) deletes the record and at most reverses cash, with no matching `-1`.

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — mirror the booking delta with a single `-1` for the same counterparty keys when the cancelled record had granted it.

**Positive regression scenario:** Cancel-before-reply leaves standing at its pre-booking value.

**Negative regression scenario:** Repeated book+cancel cycles ratchet standing upward without a delivered consultation.

## S-03 — Ready replies produce a `CONSULT_REPLY_READY` notice but no advisory alert naming the next tool for most specialists (Medium)

**Evidence:** `consultationAlerts` emits ready-advice alerts only for `agronomist`/`crop` (`:1251-1271`) and expiry alerts for `union_rep` (`:1272-1289`); pending alerts (`:1234-1250`) use `consultEnablingTool` on an unresolved record, which returns the status tool (`:1001-1016`).

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#consultationAlerts` and `#consultEnablingTool` — emit a resolved-reply alert for every specialist whose reply is fresh, using the persisted suggestion to name the next enabling tool.

**Positive regression scenario:** A resolved vet/nutritionist/accountant/lawyer reply appears in observation with its suggestion and next tool.

**Negative regression scenario:** The agent sees only a generic notice plus a status call, and must re-open status to learn the suggestion.

## S-04 — Cancellation refunds only accountant and union-rep; other specialists forfeit the full fee silently (Medium)

**Evidence:** `cancelConsultation` sets `refundable = specialistId === accountant || union_rep` (`consultation.ts:1312-1315`); other specialists delete the record with no ledger reversal (`:1335-1349`).

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — make the refund policy explicit and published per specialist (or post a documented forfeiture entry) instead of a silent fee retention.

**Positive regression scenario:** A cancelled vet/lawyer/agronomist/nutritionist consult has a visible fee outcome.

**Negative regression scenario:** The fee debit remains with no receipt, record or explanation of the forfeiture.

## LAW-05 — Legal-review gate is bound into one sale outlet, not every contract/counterparty outlet (Medium)

**Evidence:** `contractReviewBlock` is consumed only at `src/farmbench/tools/registry/market-channels.ts:371-383`; `lienSaleGuard` is widely wired (`markets.ts`, `markets-tool-sell-spot.ts`, `machinery-auction.ts`, etc.) but is a lender guard, not the lawyer verdict. `counterpartyKind` (`negotiation.ts:31-61`) does not consume the review.

**Fix (exact file/symbol):** `src/farmbench/tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts` — call `contractReviewBlock(state)` alongside `lienSaleGuard` in each contract-sensitive sale outlet, or narrow the advertised claim to market channels.

**Positive regression scenario:** A blocked legal verdict is honoured by every contract-sensitive sale outlet.

**Negative regression scenario:** A blocked verdict stops one channel while other outlets settle the same contract.
