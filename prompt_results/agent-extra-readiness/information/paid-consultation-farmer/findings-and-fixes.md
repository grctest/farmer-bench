# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. **No fixed-seed dispatcher probe was run** (operator instruction); runtime behaviour was not re-probed, so all conclusions are source-verified static findings.

## Suspected seam verdict

The suspected cosmetic seam — replies arriving **free**, **omniscient**, **outside the closed vocabulary**, or with an **advisory-only cap** — is **largely NOT confirmed**:

| Guarantee | Live? | Observable? | Correct? |
|---|---|---|---|
| Fee debit | Yes — `professional_fees`/`cash` ledger post + `finance.cashCents` rewrite | Yes (`costCents` on record, `status`, alert) | Yes (state-priced, invariant-checked) |
| Latency | Yes — `advanceConsultationNight` every Night on `run.seed` | Yes (`arrivalDay`, `CONSULT_REPLY_READY`, `replyState`) | Yes (`now < arrival` guard) |
| Confidence scope | Yes — topic gate in `requestConsultation` | Yes (`topic`, `confidence`, `SPECIALIST_TOPICS`) | Scoped, but **not grounded** (F2) |
| Per-specialist cap | Yes — enforced in `requestConsultation` + invariant | Yes (`perSpecialistUsed`, `used`/`max`) | Bypassable by retention pruning (F1) |
| Closed vocabulary | Yes — `CONSULT_SUGGESTIONS` + invariant | Yes (`suggestion`, `enablingTool`) | Yes, but recovery is cosmetic (F3) |

---

## F1 — MEDIUM: annual and per-specialist caps are counted from *retained* records, so retention pruning resets the budget

- **Where:** `src/farmbench/engine/consultation.ts#requestConsultation` (~451–462, ~499–502, ~541) and `#pruneResolvedForRetention` (~327–364); `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` (~1565–1648).
- **Live caller chain:** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (`request` case, ~174–210) → `consultation.ts#requestConsultation` → `#pruneResolvedForRetention` → `#withConsultations`; Night close → `state/invariants.ts#assertInvariants` (~198) → `assertConsultationState` (retained-only check).
- **Why it matters:** once the 24-record store fills, each new booking retires one resolved record. Because the next request re-counts `consultationsFor(state)` (the pruned set), a specialist whose resolved records were pruned falls below six again and can be booked past `MAX_CONSULTS_PER_SPECIALIST`; the shared 24/year budget can likewise be exceeded across the season. The invariant cannot catch it because it validates only the post-prune set, which always satisfies the caps. `lat.md/tools.md` line 53 describes these as caps on *retained* requests, so the docs and the lens disagree about what "cap" means.
- **Exact fix:** add a monotonic budget to the consultation seam, e.g. `ConsultationState.annualBudget: { yearIndex: number; total: number; bySpecialist: Partial<Record<SpecialistId, number>> }`. In `requestConsultation`, derive `yearRequests` from the budget when `budget.yearIndex === clock.yearIndex` and increment `total` / `bySpecialist[specialistId]` only on the successful booking path (alongside the ledger post). Reset by `yearIndex` rather than by retention. In `assertConsultationState`, validate the budget shape and assert `total <= MAX_CONSULTATIONS` and each `bySpecialist <= MAX_CONSULTS_PER_SPECIALIST`, and cross-check against retained records. Leave `pruneResolvedForRetention` solely as storage eviction. Give `consultation.ts#consultationsForYear` a live role as the per-year accessor (it is currently test-only).

## F2 — MEDIUM: most specialist replies are ungrounded in farm state

- **Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight` (~613–711): only the accountant branch (~644–693) and the conflict-crop override (~694–700) read farm state. Vet, lawyer, nutritionist, union rep and non-conflicted agronomist suggestions are `CONFIDENT_CONSULT_SUGGESTIONS[Math.floor(actionDraw * 4)]` from the same draw as confidence.
- **Live caller chain:** `manage_consultation.request` / `consult_union_rep` → `requestConsultation` → Night `src/farmbench/engine/finance-system.ts#createFinanceSystem.run` (line 184) → `advanceConsultationNight` → `consultationAlerts` / `status` → agent decision.
- **Why it matters:** a high-confidence vet reply is unrelated to the actual herd, and a high-confidence lawyer reply is unrelated to the actual contract. The reply is domain-*scoped* but not domain-*grounded*, so the agent cannot use the paid answer as evidence about its own farm — the contract's "real decision input rather than cosmetic receipt" promise (see the `SPECIALIST_TOPICS` doc comment) is only partly met.
- **Exact fix:** ground each specialist's suggestion in a persisted, public state view before drawing: vet → herd health/withdrawal from `state.livestock`; agronomist → field scouting/resistance from `state.fields`/pest seam; nutritionist → `state.livestock` ration status + `state.inventory` feed lots; lawyer → recorded contract terms; union rep → labour filings. Where grounding is genuinely unavailable, publish an explicit `ungrounded: true` flag and price the lower fidelity accordingly instead of reporting high confidence.

## F3 — MEDIUM: the default `resolveSecondOpinion` path is a free, always-clearing conflict-verification hold

- **Where:** `src/farmbench/engine/consultation.ts#resolveSecondOpinion` (~1103–1166, else branch ~1144–1165, result `costCents: 0` at 1175); `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` `extension_bulletin` (63–71: accuracy 0.78, bias 0.02, costCents 0, `sellsRecommendation: false`).
- **Live caller chain:** `manage_consultation action=resolve_second_opinion` (and the `enablingTool` emitted by `src/farmbench/tools/registry/field-work-resistance.ts#...` ~250) → `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (`resolve_second_opinion` case, ~316–351) → `consultation.ts#resolveSecondOpinion` → `ConsultationRecord.secondOpinion.cleared = true` → crop spray hold released (`field-work-resistance.ts` ~234–255) and `applyNutritionistAdvice` `SECOND_OPINION_REQUIRED` check cleared (~877–890).
- **Why it matters:** confidence is `0.78 − 0.02 + (draw−0.5)*0.1 ∈ [0.71, 0.81]`, and `cleared = !sellsRecommendation && confidence >= 0.6`, so the most likely conflict-verification recovery always succeeds without paying for a second consult. `lat.md/scheduler.md#Contractor service contracts` presents this as verification by "a non-conflicted source", which is technically true but makes the hold cosmetic in practice.
- **Exact fix:** require a real second paid consult id for clearance (make `secondId` mandatory when clearing a conflict hold), or let the single-source draw actually fail (lower the bulletin's effective accuracy or raise the clearance threshold above its reachable band). Publish `secondOpinion.sourceIds` and a `paidVerification: boolean` on the record/alert so the agent can see whether the hold was cleared by a paid opinion or a free bulletin. Charge a fee (or explicitly disclose cost 0) through the same ledger path as a booking.

## F4 — LOW: suggestion is a deterministic function of the published confidence

- **Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight` (~614–641): `uniform(seed, 'consult.reliability', clock.day, 'reply:<id>', 0)` produces `draw`; `confidence` uses `draw` and `actionDraw = draw − biasShift` picks the suggestion.
- **Live caller chain:** same as F2 — Night `createFinanceSystem.run` → `advanceConsultationNight` → `status`/`consultationAlerts`.
- **Why it matters:** the two reply fields carry the same information (modulo the published conflict bias), so confidence does not independently qualify the suggestion.
- **Exact fix:** draw the suggestion from a separate coordinate on the same RNG stream, e.g. `uniform(seed, 'consult.reliability', clock.day, 'reply:<id>', 1)`, keeping stream isolation and determinism.

## F5 — LOW: consultation fee is recognised at booking rather than on delivery

- **Where:** `src/farmbench/engine/consultation.ts#requestConsultation` (~523–547) posts `professional_fees`/`cash` immediately; `cancelConsultation` (~1546–1578) reverses or forfeits it.
- **Live caller chain:** `manage_consultation.request` → `requestConsultation` → `postLedgerEntry` → `accountBalanceCents`.
- **Why it matters:** the outlay is real, but a delivered consult's cost is booked up to six days before the answer exists. Not a missing debit; an accounting/disclosure timing matter.
- **Exact fix:** either post to a prepaid/accrued account and recognise `professional_fees` in `advanceConsultationNight` on delivery, or keep the current posting and explicitly disclose "fee charged at booking, refundable before arrival" on the status/alert surface (the tool description already states the refund rule).

## F6 — LOW: reply draw is keyed to the delivery day rather than the request coordinate

- **Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight` (~614–620), `uniform(..., clock.day, 'reply:<id>', 0)`; `ConsultationRecord.id` already encodes request year/day (`requestConsultation` ~503–508).
- **Live caller chain:** Night `createFinanceSystem.run` → `advanceConsultationNight`.
- **Why it matters:** the value is deterministic for a fixed Night order, but coupling reply quality to when Night resolves it is fragile if settlement order or horizon changes.
- **Exact fix:** key the reliability draw on the request's own coordinate (`request.requestedYearIndex`, `request.requestedDay`, `request.id`) and drop `clock.day` from the tuple; add a comment that the draw is request-time-fixed.

## F7 — LOW: doc-named helper has no live caller; settlement authority is a different function

- **Where:** `lat.md/scheduler.md#Contractor service contracts` names `src/farmbench/engine/consultation.ts#verifiedProjectionDocumentKeys` (1690–1708) as the lender-gate verifier, but it has no production caller (only `tests/unit/contractfixes-consultation.test.ts` and `tests/unit/entity-readiness/contractors-accountant.test.ts`). The live gate is `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` → `consultation.ts#resolveProjectionArtifact` (line 638, `MISSING_DOCUMENT` ~654–666). `consultation.ts#consultationAdviceFresh` (1232–1239) and `#consultationsForYear` (302–309) are similarly test-only.
- **Live caller chain (actual):** `file_lender_package` → `resolveProjectionArtifact` → `ConsultationRecord.deliverable` — settlement is still verified, so the gate is not broken.
- **Why it matters:** under the prompt's "a published function with no caller is a defect" rule, the doc-named helper is a defect; it also risks an agent or reviewer trusting the wrong authority.
- **Exact fix:** either wire `verifiedProjectionDocumentKeys` into `file_lender_package` as the single set-based authority (and keep `resolveProjectionArtifact` as the per-id resolver it calls), or amend `lat.md/scheduler.md` to name `resolveProjectionArtifact` as the live verifier and mark `verifiedProjectionDocumentKeys` test-only/internal. Consolidate or delete `consultationAdviceFresh` / `consultationsForYear` if no production path needs them.

## Non-finding boundary notes

- **Late-year booking window:** `requestConsultation` rejects a booking whose arrival crosses into the next year (~482–494). In a 365-day run a lawyer (6-day lag) is unavailable on days 360–365 and a union rep (1-day lag) on day 365. Correct behaviour given the horizon; the agent sees the reason and must plan ahead.
- **Alias schema:** `request_consultation` inherits the canonical schema, which requires an explicit `action`/`verb`. The provider sees that requirement in the schema, so this is a usability detail, not a routing failure.

---

## Resolved since prior audit

The prior report in this folder (historical lead only) raised five findings. Re-derived against current source:

- **Prior F1 (cap from retained records)** — **still open**. Current `requestConsultation` still computes `yearRequests` from `consultationsFor(state)` and still calls `pruneResolvedForRetention`; no monotonic budget counter exists. Now tracked as **F1** above.
- **Prior F2 (ungrounded replies)** — **still open**. Only the accountant and conflict-crop branches read state. Now **F2**.
- **Prior F3 (suggestion deterministic from confidence)** — **still open**, single draw for both fields. Now **F4**.
- **Prior F4 (fee at booking)** — **still open**, now **F5** (LOW).
- **Prior F5 (draw keyed to delivery day)** — **still open**, now **F6** (LOW).

Two findings are **new** in this re-audit: **F3** (free, always-clearing second opinion) and **F7** (doc-named helper with no live caller). No prior finding was resolved by a code change in this checkout.

## Evidence labels

- **source-verified** — all findings; each includes the file/symbol and live-caller chain.
- **runtime-probed** — none; the fixed-seed dispatcher probe was skipped per operator instruction.
- **historical** — prior report in this folder, used only to seed the re-check.
