# Findings and fixes — Lawyer (re-run 2026-11-28)

Source-first re-audit. Every gap was re-verified against current `src/`; resolved items are marked **NOW-FIXED**. Severity rubric as in the prompt.

| ID | Severity | Status |
|---|---|---|
| S-01 | Medium | OPEN |
| S-02 | Medium | OPEN |
| S-03 | Medium | OPEN |
| S-04 | Medium | OPEN |
| LAW-05 | Medium | OPEN |

## S-01 — `request_consultation` is an alias, not a provider-visible schema entry (Medium, OPEN)

**Evidence:** `src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31` maps `request_consultation -> manage_consultation`; `findTool` resolves it (`registry.ts:674-676`), but `providerVisibleTools` returns only registered tools (`:736-738`) and `exportToolSchemas` projects that list (`:802-822`), exposing `manage_consultation` only. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` — register the documented name as a provider-visible entry, or update the docs/prompt to the canonical `manage_consultation action=request`.

**Positive regression scenario:** A provider listing schemas sees the documented `request_consultation` name.

**Negative regression scenario:** A provider listing schemas cannot find the documented name and must discover the alias.

## S-02 — booking standing is granted at request time but not reversed on cancellation (Medium, OPEN)

**Evidence:** `requestConsultation` applies `+1` to persisted standing for vet/agronomist/cropConsultant/nutritionist (`consultation.ts:466-498`). `advanceConsultationNight` now applies a settlement delta of `-1` for `seek_second_opinion` and `+1` otherwise (`:642-667`) — partial improvement — but `cancelConsultation` (`:1300-1355`) deletes the record with no matching `-1`, so a book+cancel cycle ratchets standing. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — mirror the booking delta with a single `-1` for the same counterparty keys when the cancelled record had granted it.

**Positive regression scenario:** Cancel-before-reply leaves standing at its pre-booking value.

**Negative regression scenario:** Repeated book+cancel cycles raise standing without a delivered consultation.

## S-03 — ready replies emit a notice but no advisory alert naming the next tool for most specialists (Medium, OPEN)

**Evidence:** `src/farmbench/engine/consultation.ts#consultationAlerts` emits ready-advice alerts only for `agronomist`/`crop` (`:1251-1271`) and expiry alerts for `union_rep` (`:1272-1289`); pending alerts call `consultEnablingTool` on an unresolved record, returning the status tool (`:1234-1250, 1001-1016`). `CONSULT_REPLY_READY` is posted at `:630-639`. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#consultationAlerts` and `#consultEnablingTool` — emit a resolved-reply alert for every specialist whose reply is fresh, using the persisted suggestion to name the next enabling tool.

**Positive regression scenario:** A resolved vet/nutritionist/accountant/lawyer reply appears in observation with its suggestion and next tool.

**Negative regression scenario:** The agent sees only a generic notice plus a status call and must re-open status to learn the suggestion.

## S-04 — cancellation refunds only accountant and union-rep; other specialists forfeit silently (Medium, OPEN)

**Evidence:** `src/farmbench/engine/consultation.ts#cancelConsultation` sets `refundable = (accountant || union_rep) && costCents > 0` (`:1312-1315`); other specialists delete the record with no ledger reversal (`:1335-1349`). The policy is now published in the tool description (`tools/registry/consultation.ts:138`), which mitigates disclosure but still leaves no forfeiture receipt. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — make the refund policy explicit and published per specialist and post a documented forfeiture entry (or refund) for every specialist.

**Positive regression scenario:** A cancelled vet/lawyer/agronomist/nutritionist consult has a visible, balanced fee outcome.

**Negative regression scenario:** The fee debit remains with no receipt, record or explanation of the forfeiture.

## LAW-05 — legal-review verdict is bound into one sale outlet, not every contract-sensitive outlet (Medium, OPEN)

**Evidence:** `contractReviewVerdict` is now state-derived and persisted (`consultation.ts:118-128,597-599,1135-1190`), but `contractReviewBlock` is consumed only at `src/farmbench/tools/registry/market-channels.ts:371`. `lienSaleGuard` is widely wired (e.g. `markets.ts:140,562,742`, `markets-tool-sell-spot.ts:175`) but is a lender guard, not the lawyer verdict. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts` — call `contractReviewBlock(state)` alongside `lienSaleGuard` in each contract-sensitive sale outlet, or narrow the advertised claim to market channels.

**Positive regression scenario:** A blocked legal verdict is honoured by every contract-sensitive sale outlet.

**Negative regression scenario:** A blocked verdict stops one channel while other outlets settle the same contract.
