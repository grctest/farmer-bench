# Findings and fixes

Re-derived on 2026-12-28 from current source. Evidence classes: `source-verified`
throughout; no `runtime-probed` claims. Ranked Critical / High / Medium / Low.

Resolved items from the prior audit are **not** re-reported as open:
single consultation registry entry with action/alias schemas, live
`contractReviewBlock`/`unionRepLabourBlock` in gated handlers, caller-forged
fee/reply rejection, per-specialist caps, brief grading, and F111-02
(`providerVisibleTools` includes alias entries).

## F111-01 — (Medium, still open) free extension-bulletin second opinion can clear a paid conflict hold

- **Location**: `src/farmbench/engine/consultation.ts#resolveSecondOpinion`
  (`:1250-1345`, specifically the `secondId === undefined` branch
  `:1305-1332`).
- **Evidence (source-verified)**: the branch calls
  `adviceSource('extension_bulletin')` (`accuracy 0.78`, `bias 0.02`,
  `sellsRecommendation false`), draws
  `uniform(seed, 'consult.reliability', clock.day, 'second:' + id, 0)`, computes
  `confidence = 0.76 ± 0.05` and `cleared = confidence >= 0.76`. That clears on
  roughly half of call-days at zero cost. The only guard is
  `target.secondOpinion?.cleared === true` (`:1259-1262`), so a failed attempt
  can be retried on a later day with a new draw. The specialist-scope half of
  the prior finding is resolved: `SECOND_OPINION_TOPICS` (`:1227-1234`) now
  covers all six specialists.
- **Impact**: a paid conflict/verification hold (spray gate, nutrition ration
  gate) is recoverable for free, so the "second paid reply" path is not
  required and the strategy's advice spend can be avoided.
- **Fix**: in `resolveSecondOpinion`, require a paid `secondId` (return
  `PRECONDITION_FAILED` with `enablingTool: manage_consultation action=request`
  when absent), or charge the extension fee and stamp a one-shot
  `secondOpinionAttempted`/`secondOpinionResolvedDay` field so the resolution
  cannot be re-rolled. Add a test.
- **Regression (positive)**: with a fresh `treat` reply and a fresh second paid
  reply, `resolve_second_opinion` returns `cleared: true`, `reconciled: true`,
  `sourceIds: [a, b]`.
- **Regression (negative)**: calling `resolve_second_opinion` with no
  `secondId` on a fresh record returns `PRECONDITION_FAILED` and leaves state
  byte-identical; calling it twice on different days does not change `cleared`.

## F111-04 — (Medium, still open) `contractReviewBlock` missing from `sell_spot`, `settle_elevator`, `settle_specialty_contract`

- **Location**: `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  (`lotSettlementGuard` at `:447-452`), `src/farmbench/tools/registry/logistics.ts`
  (`:1631-1637`), `src/farmbench/tools/registry/markets-specialty.ts`
  (`:986-993`), and the unused `consent` option in
  `src/farmbench/tools/settlement-guard.ts:113-123`.
- **Evidence (source-verified)**: only four call sites call
  `contractReviewBlock`: `markets.ts:194`, `:1219`, `:1494` and
  `market-channels.ts:535`. No `sell_spot`, `settle_elevator` or
  `settle_specialty_contract` path calls it, and every `lotSettlementGuard`
  caller passes `consent: false` (the `consent: true` branch is dead in `src/`).
- **Impact**: an agent with a `blocked` or stale lawyer review can still dump
  grain through the primary spot and elevator outlets and settle specialty
  contracts, so the sale gate is trivially bypassable.
- **Fix**: add an early `const reviewBlock = contractReviewBlock(state); if
  (reviewBlock !== null) return { state, code: reviewBlock.code, data: {
  enablingTool: reviewBlock.enablingTool, reason: reviewBlock.reason, ... } };`
  in `sell_spot`, `settle_elevator` and `settle_specialty_contract` before
  pricing/mutation, or pass `consent: true` to `lotSettlementGuard` in those
  handlers.
- **Regression (positive)**: a state with a `blocked` contract review returns
  `CONTRACT_REVIEW_REQUIRED` from `sell_spot`, `settle_elevator` and
  `settle_specialty_contract` with `enablingTool: manage_consultation` and no
  ledger/inventory change; a stale review returns `CONSULT_STALE`.
- **Regression (negative)**: after a fresh `clear` review (or with no review),
  those same calls succeed and settle normally.

## F111-05 — (High) second opinion accepts the same conflicted specialist and a stale second reply

- **Location**: `src/farmbench/engine/consultation.ts#resolveSecondOpinion`
  (`secondId` branch `:1266-1301`).
- **Evidence (source-verified)**: the branch validates only that the second
  record exists, has a suggestion, and shares the topic
  (`:1268-1276`). It does not require a different specialist, a non-conflicted
  specialist, or a fresh reply (`consultationIsFresh` is not applied). The
  committed-artifact test `tests/consultation-conflict.test.ts` builds both
  records as conflicted `agronomist/crop` and expects reconciliation to clear.
  `lat.md/scheduler.md` says a *non-conflicted* source resolves the hold.
- **Impact**: an agent can buy two conflicted consults from the same specialist
  (or reuse a previous season's stale reply) and clear its own hold; this
  defeats the second-opinion intent and the seasonal staleness guarantee.
- **Fix**: require `second.specialistId !== target.specialistId` and
  `!SPECIALISTS[second.specialistId].conflict` (or a non-selling source), and
  require `consultationIsFresh(second, clock)` before reconciliation.
- **Regression (positive)**: two *different* specialists with fresh, confident
  non-`seek_second_opinion` replies reconcile and clear.
- **Regression (negative)**: a second reply from the same specialist, or with
  `expiresDay` before the current clock, is refused with `PRECONDITION_FAILED`
  and no state change.

## F111-06 — (Medium) second-opinion clearance does not release the contract-review or union-rep gates

- **Location**: `src/farmbench/engine/consultation.ts#contractReviewFor` /
  `#contractReviewBlock` (`:1504-1560`), `#unionRepLabourBlock` (`:1476-1502`),
  `#consultEnablingTool` (`:1353-1387`).
- **Evidence (source-verified)**: `contractReviewBlock` reads only the
  persisted `contractReview` verdict; `unionRepLabourBlock` reads only
  `suggestion`/`confidence`/expiry. Neither checks `secondOpinion.cleared`.
  `consultEnablingTool` maps `seek_second_opinion` to
  `manage_consultation action=resolve_second_opinion` for every specialist.
- **Impact**: an agent following the published enabling tool for a lawyer or
  union-rep `seek_second_opinion` gets a `cleared` second opinion that changes
  nothing; the sale/payroll block persists until a new paid consult arrives.
- **Fix**: either (a) let `contractReviewFor`/`unionRepLabourBlock` treat a
  fresh, cleared `secondOpinion` as satisfying (recompute the block from it), or
  (b) point the enabling tool at a paid rebooking
  (`manage_consultation action=request`) when no second-opinion consumer exists.
- **Regression (positive)**: a blocked contract review with a cleared
  `secondOpinion` allows the sale; a union `seek_second_opinion` reply with a
  cleared second opinion allows `pay_payroll`.
- **Regression (negative)**: without the cleared second opinion, both remain
  blocked with the existing codes.

## F111-07 — (Medium) the contract-review gate is opt-in and global, not "a fresh review is required"

- **Location**: `src/farmbench/engine/consultation.ts#contractReviewFor`
  (`:1528-1535`) and `#contractReviewBlock` (`:1538-1561`).
- **Evidence (source-verified)**: with no resolved contract consult the
  function returns `undefined` → `contractReviewBlock` returns `null`, so the
  sale is allowed. The gate applies to every gated sale (any crop/product),
  not to a specific contract. `tests/unit/entity-readiness/contractors-lawyer.test.ts`
  ("LAW-01 negative: absent advice is neutral") pins this.
- **Impact**: the narrow strategy's "contract-review gate at sale" only exists
  if the agent voluntarily buys a lawyer review that happens to be adverse; a
  single adverse review globally blocks unrelated sales.
- **Fix**: if the intended gate is mandatory, require a fresh contract review
  for the relevant contract/specialty sale path (returning
  `CONTRACT_REVIEW_REQUIRED` with `enablingTool` when none exists), and scope
  the block to the reviewed contract/lot rather than every sale.
- **Regression (positive)**: a specialty contract sale with no fresh review is
  refused with `CONTRACT_REVIEW_REQUIRED` and names `manage_consultation`.
- **Regression (negative)**: a fresh `clear` review for that contract allows
  the sale and no longer blocks an unrelated spot sale.

## F111-08 — (Medium) documentation does not describe the gates the prompt targets

- **Location**: `lat.md/compliance-trade.md#Employment compliance and PPE`
  (no union-advice payroll gate), `lat.md/marketing-channels.md#Specialty contracts`
  (no `contractReviewBlock`), `lat.md/scheduler.md#Contractor service contracts`
  (claims a non-conflicted source resolves the hold, not enforced in code).
- **Evidence (source-verified)**: the only doc mention of the union gate is in
  `lat.md/information-programs.md#Professional consultations`; the two sections
  named by the audit prompt never mention `unionRepLabourBlock`,
  `contractReviewBlock`, or `consult_union_rep`.
- **Fix**: add the union payroll gate to
  `lat.md/compliance-trade.md#Employment compliance and PPE`, add the contract
  review gate to `lat.md/marketing-channels.md#Specialty contracts`, and align
  `lat.md/scheduler.md` with the enforced reconciliation rules (after F111-05).
- **Regression (positive)**: doc-link/claim check resolves the named symbols.
- **Regression (negative)**: a doc checker fails if the sections omit the
  symbols again.

## F111-09 — (Low) second-opinion API is a no-op for four of six specialists

- **Location**: `src/farmbench/engine/consultation.ts:1227-1234`,
  `:1266-1345`, `:1353-1387`.
- **Evidence (source-verified)**: `SECOND_OPINION_TOPICS` accepts vet,
  accountant, lawyer and union_rep, but only crop (`field-work-resistance.ts:241`)
  and nutrition (`consultation.ts:931`) read `secondOpinion.cleared`.
- **Impact**: `resolve_second_opinion` returns `cleared: true` with no
  downstream effect for four specialists, which can mislead an agent into
  believing a hold is lifted.
- **Fix**: after F111-06, either wire the consumers or restrict
  `SECOND_OPINION_TOPICS` and return a clear `PRECONDITION_FAILED` naming the
  real recovery for unsupported specialists.
- **Regression (positive)**: resolving a vet/accountant/lawyer/union reply
  reports an explicit non-applicable/unavailable status.
- **Regression (negative)**: a crop/nutrition resolution still returns
  `cleared` and gates treat it correctly.

## F111-10 — (Low) payroll gate is on wage payment, not wage setting

- **Location**: `src/farmbench/tools/registry/labor-payroll.ts:17-63`.
- **Evidence (source-verified)**: `unionRepLabourBlock` is consumed only by
  `pay_payroll` (and `namedDeadlines`). There is no wage-setting tool; wages
  accrue automatically.
- **Impact**: the stage text "union advice gates wage setting" is implemented
  as a gate on paying the accrued bill. This is defensible, but the agent
  cannot "set wages" and instead is blocked from settling payroll.
- **Fix**: document the gate at `pay_payroll` in the compliance doc, or add a
  wage-setting path if the intended strategy requires it.
- **Regression (positive)**: `pay_payroll` with fresh confident union advice
  pays; stale/poor advice refuses.
- **Regression (negative)**: the refusal names `manage_consultation` and does
  not post wages.

## Ranking summary

| Rank | ID | Issue |
|---|---|---|
| High | F111-05 | Second opinion clears from the same conflicted specialist / stale reply |
| Medium | F111-01 | Free extension-bulletin clearance is uncapped and re-rollable (still open) |
| Medium | F111-04 | `contractReviewBlock` missing from `sell_spot`, `settle_elevator`, `settle_specialty_contract` (still open) |
| Medium | F111-06 | Second-opinion clearance does not release contract-review/union gates |
| Medium | F111-07 | Contract-review gate is opt-in and global |
| Medium | F111-08 | Documentation omits the gated behaviour |
| Low | F111-09 | Second-opinion no-op for four specialists |
| Low | F111-10 | Payroll gate applies to payment, not wage setting |

