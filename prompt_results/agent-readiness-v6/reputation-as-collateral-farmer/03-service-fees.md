# Stage 3 — Service fees

**Stage claim:** Vet, nutritionist and contractor fees fall with standing through the documented multiplier.

**Gate verdict:** **PARTIAL — REP-01 open.** Vet and input-supplier fees are genuinely standing-discounted; nutritionist/agronomist standing is published but never lowers cash, and the contractor hire quote is seed/capacity-derived with no standing discount.

## Gate matrix

| Gate | Status | Decisive source evidence |
|---|---|---|
| Exposed | Pass | `manage_consultation` (order 92.6, domain `observe`, phase `M/A/E`, `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` lines 58-166) and its provider alias `request_consultation` (92.61, `consultationAliasToolEntries` 427-444); `consult_union_rep` (92.65); `hire_contractor` (`machinery/hire-contractor.ts:202-225`); `order_input` (inputs registry). No tool is `placeholder`/`agentSafe:false`. |
| Reachable | Pass | Booking a vet consult, a vet visit, an euthanasia procedure, a contractor job or a settled input order are real documented actions; each writes standing: `consultation.ts:548-580`, `hire-contractor.ts:1262-1276`, `input-supplier-standing.ts#withSupplierSettlementStanding`. |
| Executed | Pass | Each fee books a `professional_fees`/`veterinary`/`marketing` debit and `cash` credit through `postLedgerEntry` with `accountBalanceCents` cash mirror (`consultation.ts:523-547`, `call-vet.ts:61-68`, `hire-contractor.ts:1219-1221`). |
| Effective | **Partial** | Vet: `reputationServiceFeeMultiplier(getReputationScore(vet))` applied in `requestConsultation` (466-474), `call-vet.ts:45-53` and `animal-care.ts:1662-1667`. Input supplier: `input-market.ts#690` and `market-input-quote.ts#81`. Nutritionist/agronomist: **no cash application** (REP-01). Contractor: `contractorWeekQuote` (`contractor-capacity.ts#323-355`) has no standing term. |
| Observable and recoverable | Pass | `manage_consultation action=status` publishes `vetStanding`, `cropConsultantStanding`, `nutritionistStanding` (`registry/consultation.ts:250-252`) from `consultation.ts#vetConsultStanding` / `#cropConsultantStanding` / `#nutritionistConsultStanding` (1647-1683), each carrying `score/band/price/terms`. `get_reputation` also exposes these keys. |
| Settled and durable | Pass | Consultation records live in `extendedSystems.consultations.requests` with `costCents`, validated by `assertConsultationState`; contractor standing in `reputation.counterparties.contractor`; supplier standing under `input_supplier:<id>` plus legacy key. All survive reload (`assertStandingReloadRoundTrip`). |
| Repeatable and economical | Pass | Per-specialist standing grows +1 on booking and +1 on a resolved non-verification reply (`consultation.ts:548-580, 765-787`), decays -1 on cancel (1605-1639); supplier standing +1/+2 per settled order, -1 on cancellation, once-keyed (`input-supplier-standing.ts#19-48`). |

## Evidence matrix

| Claim | Source symbol | Evidence class | Note |
|---|---|---|---|
| Vet consultation fee is standing-priced | `consultation.ts#requestConsultation` (463-474) | source-verified | `specialistId === 'vet' ? reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet)) : 1`. |
| Vet procedures are standing-priced | `livestock/call-vet.ts` (45-53), `tools/registry/animal-care.ts:1660-1667` | source-verified | Fee and disposal scale by the same multiplier. |
| Reputation service multiplier authority | `reputation.ts#reputationServiceFeeMultiplier` (119-121) | source-verified | `2 - reputationPriceMultiplier(score)`; neutral 50 → 1.0, trusted 85 → 0.97, 100 → 0.95. |
| Input-supplier service fee is standing-priced | `input-market.ts:690`, `market-input-quote.ts#81` | source-verified | Resolved seam; single writer `reputation.ts#recordInputSupplierStanding` (390-420). |
| Nutritionist/agronomist standing published but not applied | `registry/consultation.ts:250-252`, `consultation.ts#nutritionistConsultStanding`/`#cropConsultantStanding` (1657-1683) vs `consultation.ts#requestConsultation:465-470` | source-verified | **REP-01.** Fee branch is `: 1` for every non-vet specialist. |
| Contractor job credits standing but does not discount hire | `hire-contractor.ts:1262-1276` vs `contractor-capacity.ts#contractorWeekQuote` (323-355) | source-verified | Quote from seed/capacity only; no `reputationServiceFeeMultiplier(COUNTERPARTY.contractor)` call. Secondary instance of REP-01's pattern. |
| Vet standing scales advice confidence, other specialists do not | `consultation.ts#advanceConsultationNight` (601-603, 622) | source-verified | `terms = request.specialistId === 'vet' ? vetTerms : 1`; published nutritionist/agronomist `terms` are never consumed. |

## Complete trace

1. **Public tool/action + schema.** `manage_consultation` with `action`/`verb` = `request` requires `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`; `status`, `apply_advice`, `cancel`, `resolve_second_opinion` take `id`/`requestId`/`secondId`/`consultationId` (`registry/consultation.ts#consultationToolEntries`, 58-166). Alias `request_consultation` forces `action:'request'` (427-444). `hire_contractor` takes service/field/acres/week/rate and ignores over-market offers (`machinery/hire-contractor.ts:202-225, 590-613`).
2. **Registration and availability.** `consultationToolEntries` and `consultationAliasToolEntries` are spread into `orderedTools` → `TOOL_REGISTRY` (`registry.ts#TOOL_REGISTRY`, 844-905); `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` as in stage 1. `hire_contractor` additionally gated by `externalLaborAllowed` (`registry.ts:1071`).
3. **Handler.** `registry/consultation.ts:173-355` switch: `request` → `requestConsultation(state, specialistId, topic, brief, state.clock, requestKey)` (183-190); `status` → standing views (250-252); `apply_advice` → `applyNutritionistAdvice`; `cancel` → `cancelConsultation`; `resolve_second_opinion` → `resolveSecondOpinion`.
4. **Engine mutation.** `requestConsultation` (`consultation.ts#367-586`) validates specialist/topic/brief/duplicates/caps, computes `feeMultiplier` (465-470), checks cash, computes arrival via `addInfoDays`, mints `CONSULT-<year>-<day>-<suffix>` id, posts `professional_fees`/`cash` ledger (523-539), mirrors `finance.cashCents` from `accountBalanceCents` (540-547), and adjusts vet/agronomist/nutritionist reputation +1 (548-580).
5. **Scheduler/Night caller.** `advanceConsultationNight` (`consultation.ts#593-788`) is called from `finance-system.ts:184` on the Night pass; it resolves due replies on the `consult.reliability` stream, applies `vetTerms` to confidence only for vet (601-603, 622), writes notices and settles specialist standing (765-787). Supplier standing settles from `input-market.ts:980`.
6. **Persisted state and invariants.** `extendedSystems.consultations.requests[]` (cap `MAX_CONSULTATIONS=24`, `MAX_CONSULTS_PER_SPECIALIST=6`, validated by `assertConsultationState`, `tools.md:53`); `reputation.counterparties.{vet,agronomist,crop_consultant,nutritionist,input_supplier}`; `programsState.applications` one-shot markers. `assertStandingReloadRoundTrip` proves reload stability.
7. **Observation or alert.** `consultationAlerts` (`consultation.ts#1422-1521`) feeds `buildObservation`; `manage_consultation status` publishes standing blocks including the misleading nutritionist/agronomist `terms`.
8. **Ledger/NAV settlement.** `professional_fees` debit / `cash` credit (or `veterinary`), cash derived from ledger; no separate NAV bucket for fees — they reduce cash and thus NAV through the normal cash bucket. Contractor hire posts cost at `hire-contractor.ts:1219-1221`.
9. **Exact source symbols.** `consultation.ts#{SPECIALISTS, requestConsultation, advanceConsultationNight, vetConsultStanding, nutritionistConsultStanding, cropConsultantStanding, MAX_CONSULTATIONS, MAX_CONSULTS_PER_SPECIALIST}`; `reputation.ts#reputationServiceFeeMultiplier`; `registry/consultation.ts#{consultationToolEntries, consultationAliasToolEntries}`; `livestock/call-vet.ts`; `animal-care.ts:1662`; `input-market.ts:690`; `market-input-quote.ts:81`; `hire-contractor.ts:1262`; `contractor-capacity.ts#contractorWeekQuote`.

## Finding attached to this stage

**REP-01 [Medium]** — `requestConsultation` discounts only the vet fee; nutritionist/agronomist standing multipliers are published in status but never reduce cash. Exact fix, positive and negative regressions in [findings-and-fixes.md](findings-and-fixes.md#rep-01-medium-the-service-fee-discount-applies-only-to-the-vet).

**Evidence class:** source-verified throughout; no runtime probe.
