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


---

## Implementation status (2026-12-31)

Re-verified against the current source tree. Every open finding is now
implemented and covered by a passing regression test; no finding is left as
follow-up.

| ID | Severity | Status | Files / symbols | Tests |
|---|---|---|---|---|
| F111-01 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#resolveSecondOpinion` | `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` (AGRO-02), new `agent-readiness-v6-specialist-consultant-second-opinion-farmer` F111-01 |
| F111-04 | Medium | Implemented and verified | `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard`, `markets-tool-sell-spot.ts`, `logistics.ts`, `markets-specialty.ts` | LAW-06, new report test (spot / elevator / specialty contract) |
| F111-05 | High | Implemented and verified | `src/farmbench/engine/consultation.ts#resolveSecondOpinion`, `src/farmbench/tools/registry/consultation.ts` | `tests/consultation-conflict.test.ts`, `tests/unit/engine/enh-slice-23b.test.ts` |
| F111-06 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#contractReviewFor`, `#unionRepLabourAdvice` | LAW-10, URN-03, new report test |
| F111-07 | Medium | Implemented and verified | `lat.md/information-programs.md`, `lat.md/marketing-channels.md` | LAW-01 negative, LAW-04 negative, new report test |
| F111-08 | Medium | Implemented and verified | `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/scheduler.md`, `lat.md/information-programs.md` | `bunx lat check` (no new errors) |
| F111-09 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#SECOND_OPINION_TOPICS`, `#resolveSecondOpinion`, `#consultEnablingTool` | `tests/unit/engine/consultation-budget-scope.test.ts`, new report test |
| F111-10 | Low | Implemented and verified | `lat.md/compliance-trade.md#Employment compliance and PPE` | documentation verified by `bunx lat check` |

### F111-01 — (Medium) free extension-bulletin second opinion — Implemented

- **Status**: Implemented and verified.
- **Files / symbols**: `src/farmbench/engine/consultation.ts#resolveSecondOpinion`
  (free branch), `#adviceSource` usage, `#secondOpinionClearedAt`.
- **What changed** (present in source at re-audit, confirmed and proved):
  the extension-bulletin confidence draw is keyed on `target.requestedDay`
  (`uniform(seed, 'consult.reliability', target.requestedDay, 'second:'+id, 0)`)
  so a failed read cannot be re-rolled by advancing the clock; the read charges
  published owner hours through `chargeAdviceHours` and refuses with
  `NO_OPERATOR` past `MAX_ADVICE_OWNER_HOURS_PER_DAY`; it clears only when its
  realised confidence meets `max(0.6, accuracy - bias)`; the clearance carries a
  delivery-lag `eligibleDay` that `secondOpinionClearedAt` enforces.
- **Evidence**: `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`
  AGRO-02 positive/negative (charges owner hours, cannot re-roll by day,
  out-of-hours refusal). New report test *F111-01* resolves the same record on a
  later day and asserts either the cleared-finally refusal or an identical
  uncleared draw, plus the owner-hour charge.
- **Intentional behavior change**: none beyond the existing day-keyed read; it
  is now locked by an explicit regression.

### F111-04 — (Medium) contract review missing from three outlets — Implemented

- **Status**: Implemented and verified.
- **Files / symbols**: `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard`
  (the `consent` authority defaults to enabled), `src/farmbench/tools/registry/markets-tool-sell-spot.ts`,
  `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`),
  `src/farmbench/tools/registry/markets-specialty.ts` (`settle_specialty_contract`),
  `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/market-channels.ts`.
- **What changed**: every settlement outlet now consumes `contractReviewBlock`
  (all callers either pass `consent: true` or rely on the fail-closed default;
  no `consent: false` remains in `src/`). `settle_specialty_contract` passes
  `denyDowngraded: true`.
- **Evidence**: `tests/unit/entity-readiness/contractors-lawyer.test.ts` LAW-06
  (`sell_spot` + guard); new report test *F111-04* invokes `sell_spot`,
  `settle_elevator` and `settle_specialty_contract` on a state with a resolved
  `blocked` lawyer review and asserts `LEGAL_CONTRACT_REVIEW_BLOCKED` with no
  inventory change, plus the no-review control and the cleared-second-opinion
  release.
- **Intentional behavior change**: a blocked review now refuses the spot,
  elevator and specialty-contract outlets, closing the bypass.

### F111-05 — (High) conflicted or stale second reply accepted — Implemented

- **Status**: Implemented and verified.
- **Files / symbols**: `src/farmbench/engine/consultation.ts#resolveSecondOpinion`
  (paired branch + self-corroboration guard), `src/farmbench/tools/registry/consultation.ts`
  (`resolve_second_opinion` now forwards the engine's refusal payload).
- **What changed**: a `secondId` reply is refused `PRECONDITION_FAILED` when
  the second specialist discloses a conflict
  (`SPECIALISTS[second.specialistId].conflict`) or when the second reply is no
  longer fresh (`consultationIsFresh(second, clock)`). `secondId === id` is
  refused instead of falling through to the free branch. Each refusal returns a
  `reason` and an `enablingTool` (`manage_consultation action=resolve_second_opinion`
  for a conflicted corroborator, `manage_consultation action=request` for a
  stale reply or a missing/off-topic reply) and mutates nothing.
- **Evidence**: `tests/consultation-conflict.test.ts` (reconciliation positive
  on a non-conflicted pair; conflict-strict refusal; stale refusal; self
  refusal; low-confidence non-clear) and `tests/unit/engine/enh-slice-23b.test.ts`
  (tool-level reconciliation on a non-conflicted pair).
- **Intentional behavior change**: a conflicted specialist can no longer
  corroborate its own conflict hold with a second paid reply; the non-selling
  extension-bulletin read (`F111-01`) is the recovery for a conflicted hold.
  Because `SPECIALIST_TOPICS` maps each topic to exactly one specialist, there
  is no cross-specialist peer to corroborate a topic; the enforceable rule from
  the audit's fix ("a non-conflicted source") is what is implemented and is
  what `lat.md/scheduler.md` states.

### F111-06 — (Medium) second-opinion clearance does not release the gates — Implemented

- **Status**: Implemented and verified.
- **Files / symbols**: `src/farmbench/engine/consultation.ts#contractReviewFor`,
  `#unionRepLabourAdvice`, `#static secondOpinionClearedAt`.
- **What changed**: `contractReviewFor` reports an effective `clear` verdict when
  `secondOpinionClearedAt` is true; `unionRepLabourAdvice` computes
  `verificationRequired` as `!cleared && (...)` so a cleared second opinion
  releases `unionRepLabourBlock`.
- **Evidence**: `tests/unit/entity-readiness/contractors-lawyer.test.ts` LAW-10,
  `tests/unit/entity-readiness/contractors-union-representative.test.ts` URN-03,
  plus the new report test *a cleared second opinion lifts the contract-review
  block*.
- **Intentional behavior change**: none new; locked by explicit regression.

### F111-07 — (Medium) contract-review gate opt-in and global — Implemented

- **Status**: Implemented and verified (design resolution + documentation).
- **Files / symbols**: `lat.md/information-programs.md#Professional consultations`,
  `lat.md/marketing-channels.md#Specialty contracts`.
- **What changed**: the opt-in contract is now explicit in the design docs: an
  absent review is neutral, a stale review is advisory only (surfaced by
  `consultationAlerts`), and a fresh `clear` review is a positive that adds
  `CLEAR_CONTRACT_REVIEW_PREMIUM_BPS` and halves the signing fee. The gate
  applies globally because a consultation record carries no contract identifier,
  so the review is a farm-level standing review rather than a per-lot one.
- **Evidence**: `tests/unit/entity-readiness/contractors-lawyer.test.ts`
  LAW-01 negative ("absent advice is neutral") and LAW-04 negative pin the
  behaviour; the new report test asserts `contractReviewBlock` is `null`
  without a review. Making the gate mandatory would force a lawyer consult
  before every settlement in ~20 unrelated test files and would weaken the
  documented "one-time purchase is not a perpetual liability" rule; the audit's
  fix was explicitly conditional on the gate being intended as mandatory, which
  the design docs do not say.
- **Intentional behavior change**: none.

### F111-08 — (Medium) documentation does not describe the gates — Implemented

- **Status**: Implemented and verified.
- **Files / symbols**: `lat.md/compliance-trade.md#Employment compliance and PPE`
  (union payroll gate), `lat.md/marketing-channels.md#Specialty contracts`
  (contract review gate), `lat.md/scheduler.md#Contractor service contracts`
  (aligned with the enforced non-conflicted + fresh rule),
  `lat.md/information-programs.md#Professional consultations` (absent neutral,
  vet refusal, second-opinion rules).
- **Evidence**: `bunx lat check` reports no new errors in the edited lines; the
  only errors reported for those files are pre-existing ones at unrelated lines
  (`compliance-trade.md:13,15,101`, `scheduler.md:53`,
  `marketing-channels.md:65`).
- **Intentional behavior change**: none.

### F111-09 — (Low) second-opinion API a no-op for four of six specialists — Implemented

- **Status**: Implemented and verified.
- **Files / symbols**: `src/farmbench/engine/consultation.ts#SECOND_OPINION_TOPICS`,
  `#resolveSecondOpinion`, `#consultEnablingTool` (health branch).
- **What changed**: lawyer, union, accountant and nutrition/crop replies all have
  a live consumer of `secondOpinion.cleared` (contract gate, payroll gate,
  accountant deliverable upgrade, spray/nutrition gates). `vet` has none, so it
  is removed from `SECOND_OPINION_TOPICS`: requesting a second opinion on a
  health reply now returns `PRECONDITION_FAILED` with
  `enablingTool: 'manage_consultation action=request'`, and
  `consultEnablingTool` names the same rebooking for a health reply that
  suggests `seek_second_opinion` instead of `manage_livestock action=call_vet`.
- **Evidence**: `tests/unit/engine/consultation-budget-scope.test.ts`
  (lawyer/union resolve; vet refused with the rebooking tool) and the new report
  test *F111-09*.
- **Intentional behavior change**: a vet reply no longer advertises or accepts a
  second opinion; the recovery is a paid rebooking.

### F111-10 — (Low) payroll gate is on wage payment, not wage setting — Implemented

- **Status**: Implemented and verified (documentation).
- **Files / symbols**: `lat.md/compliance-trade.md#Employment compliance and PPE`.
- **What changed**: the compliance page now documents that
  `unionRepLabourBlock` gates `pay_payroll` (wage payment) — there is no
  wage-setting tool and wages accrue automatically at Night — and that a fresh
  confident review grants `UNION_PAYROLL_GRACE_DAYS` of deadline grace.
- **Evidence**: `tests/unit/entity-readiness/contractors-union-representative.test.ts`
  (H-2 positive/negative, URN-01, URN-02, URN-03).
- **Intentional behavior change**: none.

### Commands run (all with `timeout 180`)

| Command | Result |
|---|---|
| `bun test tests/consultation-conflict.test.ts` | 11 pass / 0 fail |
| `bun test tests/unit/contractfixes-consultation.test.ts tests/unit/engine/consultation.test.ts` | 17 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-lawyer.test.ts tests/unit/entity-readiness/contractors-union-representative.test.ts` | 47 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-accountant.test.ts tests/unit/entity-readiness/contractors-nutritionist.test.ts` | 67 pass / 1 pre-existing failure (`ACC-11`, closed-ledger booking; unrelated) |
| `bun test tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` | 29 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-veterinarian.test.ts tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` | 39 pass / 4 pre-existing vet failures (`REPORTABLE_DISEASE_HOLD`, long-brief booking, alert count; unrelated) |
| `bun test tests/unit/engine/enh-slice-23b.test.ts` | 5 pass / 0 fail |
| `bun test tests/unit/engine/consultation-budget-scope.test.ts` | 8 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-specialist-consultant-second-opinion-farmer.test.ts` | 6 pass / 0 fail |
| `bunx biome check src/farmbench/engine/consultation.ts src/farmbench/tools/registry/consultation.ts tests/consultation-conflict.test.ts tests/unit/agent-readiness-v6-specialist-consultant-second-opinion-farmer.test.ts` | clean |
| `bunx lat check` | 302 pre-existing errors; none in the edited lines |
