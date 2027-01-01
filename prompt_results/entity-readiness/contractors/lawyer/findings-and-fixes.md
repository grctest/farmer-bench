# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/plan-prompt/contractors-14-lawyer.md`.

Method: static source verification. Evidence class: **source-verified** for every finding. No runtime probe, `bun test`, full check chain, live model provider or catalog/config/lat.md modification was performed. Resolved items listed in the prompt brief were confirmed in source and are not re-reported as open.

## Previously resolved (verified present; not re-reported)

- **LAW-05 resolved.** `contractReviewVerdict` is derived at reply time and persisted (`src/farmbench/engine/consultation.ts#contractReviewVerdict`, `#advanceConsultationNight`), and `contractReviewBlock` is consumed at `src/farmbench/tools/registry/markets.ts:194`, `:1219`, `:1494` and `src/farmbench/tools/registry/market-channels.ts:535`. No caller-supplied verdict is read.
- **S-02 resolved.** `cancelConsultation` reverses the booking standing adjustment for vet, agronomist and nutritionist; the lawyer is standing-neutral so there is nothing to reverse (`src/farmbench/engine/consultation.ts#cancelConsultation`).

## Open findings

### LAW-06 (residual) — Contract-review gate is bypassed by the primary sale path; post-arrival forfeiture is opaque

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `contractReviewBlock` is called only at `src/farmbench/tools/registry/markets.ts:194`, `:1219`, `:1494`, `src/farmbench/tools/registry/market-channels.ts:535`, and `src/farmbench/tools/settlement-guard.ts:114` (the `consent` branch, which has no caller passing `consent: true`). It is **not** called by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`), `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1486`), `donate` (`src/farmbench/tools/registry/community.ts:1415`), `deliver_to_coop` (`src/farmbench/tools/registry/community.ts:516`), `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1880`), `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:828`), `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:622`) or `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:862`). Separately, `cancelConsultation`'s tool result only publishes `refundCents` (0 on forfeiture) with no `forfeitedCents` or `forfeiture: true` field; the notice text is the only disclosure (`src/farmbench/tools/registry/consultation.ts:309`).
- **Impact:** An agent with a `blocked` or stale lawyer review is refused on `sell_product`/`sell_forage`/`sell_direct` but can sell the same lot through `sell_spot` or `settle_elevator`. The advertised "adverse contract review can hold a sale" is therefore bypassable, and the refusal is not scoped to the reviewed contract. A cancelled-after-arrival booking looks like an ordinary success to a caller that reads only `refundCents`.
- **Proposed fix:**
  - `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard` — default `consent` to `true` (or an explicit caller-passed flag at every call site) and pass `consent: true` from `sell_spot`, `settle_elevator`, `donate`, `deliver_to_coop`, `send_to_processing`, `settle_specialty_contract`, `settle_negotiated_sale` and `sign_marketing_contract`; alternatively call `contractReviewBlock` directly in those handlers.
  - `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` cancel branch — add `forfeitedCents` (and `refunded: boolean`) to the returned data.
  - `src/farmbench/engine/consultation.ts#contractReviewBlock` — record the review id (already in `reason`) and, ideally, scope the verdict to a passed contract/deal id so unrelated sales are not blocked.
- **Positive regression scenario:** book a short-brief lawyer review, advance to a `blocked` verdict, then attempt `sell_spot` on a harvested lot → expect `CONTRACT_REVIEW_REQUIRED` (same as `sell_direct`); with a `clear` verdict → expect `sell_spot` to succeed.
- **Negative regression scenario:** no lawyer consult at all → `sell_spot`, `sell_direct` and `donate` all succeed; cancellation of a pending booking returns `refunded: true`, `forfeitedCents: 0`; cancellation after arrival returns `refunded: false`, `forfeitedCents: 30000`.

### LAW-08 — Hiring the lawyer is strictly value-negative; a stale review creates a self-inflicted sale block

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `contractReviewFor` returns `undefined` when no resolved contract consult exists (`src/farmbench/engine/consultation.ts:1504`), so `contractReviewBlock` is `null` before hiring. A `clear` verdict also returns `null` (no reward). After `STALE_ADVICE_DAYS` (90) days from arrival (`src/farmbench/engine/consultation.ts:534`, `:1545`) the same review becomes `CONSULT_STALE` and blocks the gated sale tools until a new contract review resolves. No seed, contract or path yields a positive benefit from the 30,000¢ fee.
- **Impact:** The economically rational policy is never to buy the lawyer. An agent that follows the prompt's "hire the lawyer for contract review" can only pay 30,000¢ and later be blocked on the gated sale channels (or pay again). This makes the provider impossible to justify on economic grounds.
- **Proposed fix:**
  - Add a positive consumer in `src/farmbench/engine/consultation.ts#contractReviewBlock` / a new `contractReviewTerms` that a contract or buyer gate consumes — e.g. a bounded buyer-term or penalty waiver on marketing/specialty contracts or a lien-release acceleration — so a `clear` verdict has measurable value.
  - Do not let a stale review *block* indefinitely: in `contractReviewBlock`, after expiry return a warning/readout only, or require an explicit "rely on stale" acknowledgement, so a one-time purchase is not a perpetual liability. Alternatively expose an automatic `CONSULT_STALE` observation alert with a rebooking deadline.
  - Document the expected value of a clear review to the agent in the tool description.
- **Positive regression scenario:** a fixed-seed run in which a `clear` contract review lowers a buyer/settlement term (e.g. better direct-channel price or waived penalty) by more than 30,000¢ over the remaining season → `scoreFarmRun` is higher than the no-consult control.
- **Negative regression scenario:** with the fix, a stale review does not hard-block a sale (only warns); booking then never causes a sale refusal that did not exist before the booking.

### LAW-09 — `downgraded` is a persisted verdict with no consumer

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `contractReviewVerdict` can return `'downgraded'` (confidence 0.60–0.75) at `src/farmbench/engine/consultation.ts:134`; `contractReviewBlock` checks only `review.stale` and `review.verdict === 'blocked'` (`:1545`, `:1552`). No other symbol reads `'downgraded'` (grep for it in `src/` finds only the verdict definition and the invariant vocabulary).
- **Impact:** An agent that receives `downgraded` cannot tell what, if anything, it should change; the decision is inert.
- **Proposed fix:**
  - `src/farmbench/engine/consultation.ts#contractReviewBlock` — either treat `downgraded` as a reduced-severity gate (e.g. block only `sell_direct`, allow `sell_spot`, and return a distinct `CONTRACT_REVIEW_DOWNGRADED` code) or add the code/consumer in `src/farmbench/engine/markets.ts` settlement.
  - If inert by design, remove `'downgraded'` from `CONTRACT_REVIEW_VERDICTS` and `src/farmbench/engine/state/invariants-extra.ts:1147` to keep state vocabulary honest.
- **Positive regression scenario:** a `downgraded` review changes a sale outcome or a published code that the sale tools return and the status readout explains.
- **Negative regression scenario:** a `clear` review still returns no block; a `blocked` review still returns the hard code.

### LAW-10 — `resolve_second_opinion` cannot clear a blocked contract review

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** A short-brief lawyer reply with confidence < 0.60 sets `suggestion: 'seek_second_opinion'` and `contractReview: 'blocked'` (`src/farmbench/engine/consultation.ts:676`, `:749`). `consultEnablingTool` names `manage_consultation action=resolve_second_opinion` (`:1377`). `resolveSecondOpinion` records `secondOpinion.cleared` (`:1243`), but `contractReviewFor` still returns the persisted `contractReview: 'blocked'` (`:1504`) and `contractReviewBlock` ignores `secondOpinion` (`:1538`).
- **Impact:** The advertised recovery path does not recover. The agent is told to resolve a second opinion, pays no fee, receives `cleared: true`, and still cannot sell through the gated channels.
- **Proposed fix:**
  - `src/farmbench/engine/consultation.ts#contractReviewFor` — if `latest.secondOpinion?.cleared === true`, treat the effective verdict as `clear` (or return a `cleared` boolean that `contractReviewBlock` honours).
  - `src/farmbench/engine/consultation.ts#contractReviewBlock` — check `latest.secondOpinion?.cleared` before returning `CONTRACT_REVIEW_REQUIRED`.
- **Positive regression scenario:** blocked short-brief lawyer review → `resolve_second_opinion` → cleared → `contractReviewBlock` returns `null` → `sell_direct` succeeds.
- **Negative regression scenario:** an uncleared second opinion keeps `blocked`; a `clear` review is unaffected; a resolved record cannot be re-cleared after `cleared: true`.

### LAW-11 — Contract-topic advice maps to crop enabling tools

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `consultEnablingTool` (`src/farmbench/engine/consultation.ts:1353`) special-cases only `health` and `nutrition`; every other topic falls into a generic match where `treat → 'spray_field'`, `change_plan → 'record_crop_plan'`, `investigate → 'scout_field'`. The lawyer's `suggestion` is one of `treat`/`change_plan`/`investigate`/`no_action`/`seek_second_opinion`.
- **Impact:** `manage_consultation status`, the observation alert and the ready card tell an agent that its legal advice is resolved by spraying a field or recording a crop plan.
- **Proposed fix:**
  - `src/farmbench/engine/consultation.ts#consultEnablingTool` — add a `request.topic === 'contract'` branch returning contract-appropriate tools, e.g. `'manage_consultation action=status'` for `treat`/`change_plan`, `'manage_consultation action=resolve_second_opinion'` for `seek_second_opinion`, and `'none'` for `no_action`/`investigate`.
- **Positive regression scenario:** a settled contract consult reports `enablingTool` that is one of the contract-relevant registered tools and never `spray_field`/`scout_field`/`record_crop_plan`.
- **Negative regression scenario:** health and nutrition enabling tools remain unchanged (`manage_livestock action=call_vet`, `manage_consultation action=apply_advice`).

### LAW-12 — No dispute, negotiation or lien-release integration

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** No dispute symbol exists in `src/` (search for "dispute" returns nothing). `counterpartyKind` and the negotiation tools (`src/farmbench/engine/negotiation.ts:33`; `src/farmbench/tools/registry/advanced-systems.ts:394`, `:536`, `:622`) have no consultation import and never read `contractReviewFor`. `lienSaleGuard` (`src/farmbench/engine/lender.ts:912`) reads only `programsState.applications`. The only legal consumer is `contractReviewBlock` on three sale tools.
- **Impact:** The audit prompt's "dispute and negotiation support" are not implemented; a lawyer engagement cannot influence a negotiation, a lien release or any contract term. What is documented is only the contract-review sale gate.
- **Proposed fix:**
  - Add a `contractReviewFor` read to `src/farmbench/engine/negotiation.ts#negotiationRound` (or the offer handler `src/farmbench/tools/registry/advanced-systems.ts`) to adjust concession/acceptance logic, and to `src/farmbench/engine/lender.ts#lienSaleGuard` (or a legal-release path) so a clear review can speed release; or explicitly document in `lat.md/information-programs.md` and the tool description that dispute/negotiation support is advisory-only and unwired.
- **Positive regression scenario:** with a clear, fresh contract review, a negotiation round gets a bounded concession or a lien release is allowed; with a blocked/stale review, the same path reverts or refuses with a helpful code.
- **Negative regression scenario:** no consultation leaves negotiation and lien mechanics byte-identical to current behaviour.

### LAW-13 — `CONTRACT_REVIEW_REQUIRED` collides with the apiary contract hold and maps to `manage_bees`

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `CONTRACT_REVIEW_REQUIRED` is emitted by the lawyer gate (`src/farmbench/engine/consultation.ts:1554`) and by the apiary colony-reservation gate (`src/farmbench/engine/bees.ts:2243`, `:2307`). `src/farmbench/engine/observe-alerts.ts:5737` maps `CONTRACT_REVIEW_REQUIRED` to `manage_bees`.
- **Impact:** Any notice using the code points at the wrong enabling tool, and an agent cannot tell from the code whether it needs the lawyer or to cancel a pollination contract.
- **Proposed fix:**
  - Add a new code (e.g. `LEGAL_CONTRACT_REVIEW_BLOCKED`) to `src/farmbench/tools/tool-codes.ts` for the lawyer gate and keep `CONTRACT_REVIEW_REQUIRED` for the apiary hold, or update `NOTICE_TOOL_BY_CODE` to map by context/message.
- **Positive regression scenario:** a lawyer-blocked sale returns the legal-specific code and its `enablingTool` is `manage_consultation`; an apiary hold returns `CONTRACT_REVIEW_REQUIRED` with `manage_bees`.
- **Negative regression scenario:** no other code loses its mapping; the existing `CONTRACT_REVIEW_REQUIRED` cases still validate.

### LAW-14 — No observation warning for a blocked review or impending expiry

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `consultationAlerts` (`src/farmbench/engine/consultation.ts:1605`) publishes pending, ready and already-expired alerts only. It ignores `contractReview` and the expiry horizon; `buildObservationTail` merely merges those alerts (`src/farmbench/engine/observe-views.ts:7624`).
- **Impact:** An agent learns of `CONTRACT_REVIEW_REQUIRED` or `CONSULT_STALE` only when a sale is refused, and has no chance to rebook before the 90-day cliff.
- **Proposed fix:**
  - `src/farmbench/engine/consultation.ts#consultationAlerts` — when `contractReviewFor(state)` returns a non-stale `blocked` verdict, emit a `contract-review-blocked` alert; when expiry is within, say, 7 days, emit a `low` rebooking alert naming `manage_consultation`.
- **Positive regression scenario:** three days before a review's `expiresDay`, the observation contains a rebooking alert; a blocked review appears in the observation before any sale attempt.
- **Negative regression scenario:** no review → no alert; a `clear`, fresh review emits no blocking alert.

### LAW-15 — `bias` is subtracted from confidence for no-conflict specialists

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `confidence = (accuracy * briefQuality − specialist.bias + (draw − 0.5) * 0.2)` for every specialist (`src/farmbench/engine/consultation.ts:659`). The lawyer's published `accuracy` is 0.84 and `bias` 0.03, so a full brief's mean confidence is 0.81, not 0.84.
- **Impact:** The documented accuracy does not equal the realised mean confidence; a fairness-aware reader would find the published band slightly overstated.
- **Proposed fix:** in `src/farmbench/engine/consultation.ts#advanceConsultationNight`, subtract `bias` only when `specialist.conflict` is true (matching the documented "bias tilts the draw for conflicted specialists"), or document that bias is a confidence penalty for all specialists.
- **Positive regression scenario:** a no-conflict lawyer's mean confidence for a full brief equals 0.84 within the noise window; a conflicted consultant's suggestion distribution still tilts.
- **Negative regression scenario:** vet/accountant/union_rep confidence draws are unchanged when no fix is applied to them; invariant thresholds remain valid.

### LAW-16 — Brief quality is length-only

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `briefQuality = clamp(0.5, 1, 0.6 + storedBrief.length / 200)` (`src/farmbench/engine/consultation.ts:530`).
- **Impact:** A long, irrelevant or contradictory brief scores 1.0, so "grades the brief" is really "counts the characters". This is the difference between a blocked and a clear review for a borderline short brief.
- **Proposed fix:** extend the grading in `src/farmbench/engine/consultation.ts#requestConsultation` to reward the presence of contract-relevant signals (e.g. payment terms, delivery, lien, dates) instead of raw length; keep the length floor as a minimum only.
- **Positive regression scenario:** an 80-character brief containing only `a` scores below a specific, structured contract brief of the same length.
- **Negative regression scenario:** a long generic brief cannot exceed the published accuracy ceiling; a brief below `MIN_BRIEF_CHARS` is still rejected.

## Implementation status (post-remediation)

All open findings from this audit are now implemented and covered by regression tests in `tests/unit/entity-readiness/contractors-lawyer.test.ts` (run 2026-12-31).

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| LAW-06 residual | High | Implemented and verified | `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard` (consent defaults true; new `denyDowngraded`); `src/farmbench/tools/registry/markets.ts#sell_product/sell_forage/sellFinishedGoodLot/sign_marketing_contract/send_to_processing`; `markets-tool-sell-spot.ts#sell_spot`; `market-channels.ts#sell_direct`; `logistics.ts#settle_elevator`; `markets-specialty.ts#settle_specialty_contract`; `advanced-systems.ts#settle_negotiated_sale`; `community.ts#deliver_to_coop/donate` (guard default); `src/farmbench/engine/consultation.ts#cancelConsultation` and `tools/registry/consultation.ts` cancel branch (`refunded`, `forfeitedCents`, `refundCents`) | `tests/unit/entity-readiness/contractors-lawyer.test.ts` — “LAW-06 positive: sell_spot and the shared outlet guard enforce the review”, “LAW-06 negative: cancel publishes refunded/forfeited fields”; direct probe confirmed `sell_spot` now returns `LEGAL_CONTRACT_REVIEW_BLOCKED`. |
| LAW-08 | High | Implemented and verified | `src/farmbench/engine/consultation.ts#contractReviewBlock` (stale review no longer blocks; `contractReviewActive`, `CLEAR_CONTRACT_REVIEW_PREMIUM_BPS`, `CLEAR_CONTRACT_REVIEW_FEE_MULTIPLIER`); `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (clear review adds 100 bps to the offer and halves signing fees); `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` (bounded legal leverage) | “LAW-08 positive: a clear review improves contract terms by more than the fee” (measured benefit 42,850c on a 5,000 bu min-price contract vs 30,000c fee); stale review assertion in “LAW-04 positive”. |
| LAW-09 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#contractReviewBlock` (`LEGAL_CONTRACT_REVIEW_DOWNGRADED` when `denyDowngraded`); strict contract outlets pass it (`sell_direct`, `sign_marketing_contract`, `settle_specialty_contract`, `settle_negotiated_sale`) | “LAW-09 positive: downgraded is a distinct strict-contract refusal”. |
| LAW-10 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#contractReviewFor` now treats a cleared second opinion as an effective `clear` verdict; `consultEnablingTool` contract branch names the contract readout once cleared; status publishes effective `contractReview` | “LAW-10 positive: a cleared second opinion resolves a blocked review”. |
| LAW-11 | Medium | Implemented and verified | Already present in the tree: `src/farmbench/engine/consultation.ts#consultEnablingTool` contract branch (`get_contract_terms` / `get_contract_settlement`, never crop tools); added regression test | “LAW-11 positive: contract advice names contract tools, never crop tools”. |
| LAW-12 | Medium | Implemented and verified (negotiation + dispute); lien-release remains lender-authority by design | `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` accepts a state-derived `legalReviewClear` concession; `src/farmbench/tools/registry/advanced-systems.ts` reads `contractReviewFor` for `make_negotiation_offer`; second-opinion dispute recovery now clears a blocked review (LAW-10). Lien release intentionally stays funded-payoff gated; overriding it would weaken a collateral guard. | “LAW-12 positive: a clear review gives a bounded negotiation leverage”. |
| LAW-13 | Low | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`LEGAL_CONTRACT_REVIEW_BLOCKED`, `LEGAL_CONTRACT_REVIEW_DOWNGRADED`); `src/farmbench/engine/consultation.ts#contractReviewBlock`; `src/farmbench/engine/observe-alerts.ts` maps the new codes to `manage_consultation` and keeps apiary `CONTRACT_REVIEW_REQUIRED` on `manage_bees` | “LAW-13 positive: lawyer refusal uses a legal-specific code”; apiary test still passes `CONTRACT_REVIEW_REQUIRED`. |
| LAW-14 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#consultationAlerts` emits `:contract-blocked` and `:expiring` alerts (new `CONTRACT_REVIEW_EXPIRY_WARNING_DAYS = 7`) | “LAW-14 positive: observation warns about a blocked or expiring review”. |
| LAW-15 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#advanceConsultationNight` applies `bias` only when `specialist.conflict` is true | “LAW-15 positive: no-conflict lawyer confidence is not bias-discounted” (observed draws above the old bias-capped ceiling). |
| LAW-16 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#briefQualityFor` grades contract briefs from named terms with the length floor as a lower bound; `requestConsultation` uses it | “LAW-16 positive: contract brief content beats raw length”. |

### Intentional behavior changes and comparability notes

- A stale contract review is now advisory-only (observation warning) rather than a permanent `CONSULT_STALE` sale block.
- A `blocked` review now returns `LEGAL_CONTRACT_REVIEW_BLOCKED`; `CONTRACT_REVIEW_REQUIRED` remains the apiary hold code. Strict long-term contract outlets also refuse `downgraded` with `LEGAL_CONTRACT_REVIEW_DOWNGRADED`.
- No-conflict specialists (vet, accountant, union rep, lawyer) no longer receive the hidden bias confidence penalty; determinism is preserved, but golden/reference runs that consult these specialists will see different confidence/suggestion/contractReview hashes. Marketing-contract price/fee hashes change only when a fresh clear lawyer review is active. No golden/reference artifact was regenerated here.
- Lien-release remains a payoff-gated lender authority; a lawyer review cannot override collateral. Dispute recovery is routed through `resolve_second_opinion` clearing the blocked review.
