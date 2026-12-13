# Findings and fixes - lawyer (`lawyer`)

Counts: Critical 0 - High 0 - Medium 5 - Low 3.
All findings are **source-verified**; none are runtime-probed. Runtime behaviour is **not re-probed**.

---

## LAW-01 (Medium) - The contract-review gate covers only some sale outlets

- **Evidence:** source-verified.
- **Location:** `contractReviewBlock` consumers at `src/farmbench/tools/registry/markets.ts:180,763,1003` and `src/farmbench/tools/registry/market-channels.ts:501`; no other registry imports it.
- **Why:** the prompt's "every sale outlet enforces the same gates" fails: negotiation settlement, option settlement, co-op/direct delivery and other settlement paths do not consult the review, so a blocked verdict stops some sales but not others.
- **Fix:** route every sale/settlement path through one shared gate that includes `contractReviewBlock` (as `lienSaleGuard` already is on several paths).
- **Positive regression:** a blocked review refuses all sale outlets, with the same code and enabling tool.
- **Negative regression:** an absent review stays neutral (`contractReviewBlock` returns null).

## LAW-02 (Medium) - The review is not tied to a contract and blocks all gated sales

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1250-1306`.
- **Why:** `contractReviewFor` takes the latest resolved contract-topic request regardless of which contract, field, buyer or product the brief concerned, and `contractReviewBlock` then applies to every gated outlet. One blocked review of an unrelated contract freezes all gated sales.
- **Fix:** persist the reviewed contract/counterparty/product scope on the request and match it in the block; keep an unscoped review advisory.
- **Positive regression:** a blocked review blocks only sales in its scope.
- **Negative regression:** a stale or blocked review still blocks its own scope.

## LAW-03 (Medium) - Cancelling a lawyer consult forfeits the full 30,000c

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1424-1458`.
- **Why:** only accountant and union-rep consults are refundable; a lawyer cancel posts the fee to `losses` with a notice. For the most expensive specialist, a mistaken brief costs the whole fee.
- **Fix:** allow a pre-arrival refund (or partial refund), consistent with the accountant, or document the no-refund term in the tool description.
- **Positive regression:** an unreplied lawyer consult cancel returns the fee.
- **Negative regression:** a resolved consult still cannot be cancelled.

## LAW-04 (Medium) - The global 24-consult cap is lifetime, and the readout counts lifetime use against a per-year cap

- **Evidence:** source-verified.
- **Location:** `consultation.ts:95,388-398,1330-1345`; `src/farmbench/tools/registry/consultation.ts:188-195`.
- **Why:** resolved requests are never pruned, so the tool permanently exhausts at 24 lifetime requests, while the per-specialist 6 cap resets yearly and the readout sums lifetime use.
- **Fix:** prune or per-year the global cap; count current-year per-specialist use and label it.
- **Positive regression:** a year-2 lawyer request succeeds after six year-1 consults.
- **Negative regression:** the seventh same-year lawyer consult is still refused without charge.

## LAW-05 (Medium) - A `seek_second_opinion` lawyer reply cannot be resolved

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1019-1028`; `:570-575`; `:1112-1128`.
- **Why:** a low-confidence lawyer reply is labelled `seek_second_opinion` and the alert names `resolve_second_opinion`, but `resolveSecondOpinion` accepts only agronomist/crop and nutritionist/nutrition; the lawyer action returns `PRECONDITION_FAILED`. The contract gate then stays blocked until a new paid review or expiry.
- **Fix:** accept lawyer/contract records in `resolveSecondOpinion`, or map the lawyer's low-confidence reply to an explicit rebook action.
- **Positive regression:** a low-confidence lawyer reply resolves against a second reply, or the alert names a working tool.
- **Negative regression:** other specialists' reconciliation is unchanged.

## LAW-06 (Low) - The lawyer is standing-neutral: no counterparty reputation exists

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/reputation.ts:18-41`; `consultation.ts:477-508,697-720,1490-1510`.
- **Why:** there is no `COUNTERPARTY.lawyer`, so a trusted or damaged relationship cannot exist; no band is moved.
- **Fix:** document the neutrality explicitly (status/catalog) or add a counterparty with a defined effect.
- **Positive regression:** the status output states standing-neutral, or a standing value exists and moves.
- **Negative regression:** no other counterparty is affected.

## LAW-07 (Low) - A `downgraded` verdict has no gate effect

- **Evidence:** source-verified.
- **Location:** `consultation.ts:124-140,1284-1306`.
- **Why:** the verdict vocabulary is clear/downgraded/blocked, but `contractReviewBlock` only blocks `blocked` and stale reviews; `downgraded` is displayed and then ignored, so the middle outcome changes nothing.
- **Fix:** give `downgraded` a defined consequence (e.g., require a second review, reduce sale volume, or add a warning field the outlet reads) or remove it from the verdict vocabulary.
- **Positive regression:** a downgraded review produces an observable, documented consequence.
- **Negative regression:** clear reviews remain unrestricted and blocked reviews still block.

## LAW-08 (Low) - `request_consultation` is an alias entry, not a primary registration

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/consultation.ts:391-410`; `src/farmbench/tools/registry.ts:1066`.
- **Why:** the documented request entry is a spread alias over `manage_consultation`; the schema is shared so no argument is missing.
- **Fix:** correct the documentation or make the documented name primary.
- **Positive regression:** docs and registration agree.
- **Negative regression:** both names route to the same handler.

---

## Shared notes

- S-02 is resolved: the cancel path reverses standing where a counterparty exists (the lawyer has none).
- LAW-05 from the prior run (contract review verdict state-derived and consumed) is confirmed resolved.
- LAW-06 from the prior run remains: un-gated outlets (LAW-01) and forfeiture on cancel (LAW-03).
