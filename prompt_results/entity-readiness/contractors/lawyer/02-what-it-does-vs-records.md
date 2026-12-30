# 02 — What the lawyer actually does versus what it only records

**Stage result: Partially functional** (source-verified; no runtime probe).

The lawyer does change a real decision: at reply time `advanceConsultationNight` derives a persisted `contractReview` verdict from the stabilised confidence/suggestion draw, and `contractReviewBlock` turns a `blocked` or stale review into a refusal on some sale paths. However, the review is **not bound to any contract, counterparty or deal** — it is a single global state derived from the latest contract-topic consultation — and it is consumed by only a subset of sale outlets. No dispute system exists, and no negotiation, lien-release or buyer-term path reads legal advice. The `downgraded` verdict changes nothing.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Reply produces a persisted verdict | `contractReview` set at reply time from `contractReviewVerdict(confidence, suggestion)` for `topic === 'contract'` | source-verified | `src/farmbench/engine/consultation.ts:749` |
| Verdict vocabulary | `clear` / `downgraded` / `blocked`; `blocked` if suggestion `seek_second_opinion` or confidence < 0.6; `downgraded` if < 0.75; else `clear` | source-verified | `src/farmbench/engine/consultation.ts:125`, `:134` |
| State-derived, not caller-set | `contractReview` is never accepted from tool args; a caller-supplied value is rejected/ignored at `validateToolArgs` and never read by the handler | source-verified | `src/farmbench/tools/registry/consultation.ts:76`; `src/farmbench/engine/consultation.ts:749` |
| Real consumer #1 | `sell_product` (both finished-good and livestock-product) refuses with the review code | source-verified | `src/farmbench/tools/registry/markets.ts:194`, `:1494` |
| Real consumer #2 | `sell_forage` refuses with the review code | source-verified | `src/farmbench/tools/registry/markets.ts:1219` |
| Real consumer #3 | `sell_direct` refuses with the review code | source-verified | `src/farmbench/tools/registry/market-channels.ts:535` |
| Un-gated primary outlets | `sell_spot`, `settle_elevator`, `deliver_to_coop`, `donate`, `send_to_processing`, `settle_specialty_contract`, `settle_negotiated_sale`, `sign_marketing_contract` do not read the block | source-verified | absence of `contractReviewBlock` in those handlers; only the five call sites above exist |
| Dead verdict | `downgraded` has no consumer — `contractReviewBlock` tests only `stale` and `blocked` | source-verified | `src/farmbench/engine/consultation.ts:1545`, `:1552` |
| Global scope | `contractReviewFor` selects the latest resolved record with `topic === 'contract'` regardless of counterparty, contract or subject; the API takes no subject | source-verified | `src/farmbench/engine/consultation.ts:1504` |
| No dispute engine | no dispute symbol/tool exists anywhere in `src/` (search for "dispute" returns nothing) | source-verified | repository search |
| No negotiation integration | `counterpartyKind` / negotiation offer and settlement handlers never read consultations; negotiation outcome depends on catalog profile and standing only | source-verified | `src/farmbench/engine/negotiation.ts:33`; `src/farmbench/tools/registry/advanced-systems.ts:394`, `:536`, `:622` |
| No lien-release guard integration | `lienSaleGuard` reads `programsState.applications` pledge/release markers only | source-verified | `src/farmbench/engine/lender.ts:912` |
| No fee-without-advice path | a successful request always creates a record whose `arrival` is inside the current year and resolves on Night; cross-year arrival is refused before the debit | source-verified | `src/farmbench/engine/consultation.ts:513`, `:629` |

## Complete trace

- **Exposed/Reachable/Executed:** see [01-identity-service-discovery.md](01-identity-service-discovery.md). At reply, `advanceConsultationNight` computes `confidence = clamp(round3(accuracy*briefQuality − bias + (draw−0.5)*0.2)*terms)`; for the lawyer `terms = 1`, `accuracy = 0.84`, `bias = 0.03`, so a full brief (quality 1.0) yields 0.71–0.91. A short brief (12 chars → quality 0.66) yields 0.424–0.624, so ~62% of draws fall below 0.60.
- **Effective:** `contractReviewBlock(state)` is the single authority. It returns `CONSULT_STALE` if the latest contract review is past its 90-day expiry (inclusive on the expiry day), `CONTRACT_REVIEW_REQUIRED` if the verdict is `blocked`, otherwise `null`. Consumers: `sell_product`, `sell_forage`, `sell_direct`. `lotSettlementGuard` supports a `consent` authority that calls the same block, but no caller passes `consent: true`, so that path is dead.
- **Observable:** `manage_consultation status` publishes `contractReview` on each request; `contractReviewBlock` carries `enablingTool: 'manage_consultation'` and a reason naming the review id. There is no observation alert when a review blocks or when it expires (LAW-14).
- **Settled:** no ledger entry is posted when the verdict resolves; the only ledger effect is the original 30,000¢ fee.
- **Repeatable:** a later contract consult becomes the new "latest" once it resolves; a pending one does not override the prior verdict.

## Verdict

The lawyer is not record-only — a `blocked` review does block real settlement on `sell_product`/`sell_forage`/`sell_direct` — but the effect is global (not tied to a contract), bypassed by the main spot/elevator outlets, ignores `downgraded`, and provides no dispute or negotiation capability. **Partially functional.**
