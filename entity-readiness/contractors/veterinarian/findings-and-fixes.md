# Findings and fixes — `vet` specialist

All findings are **source-verified** from current `src/`; no runtime probe was run. Severity: Critical (core-loop blocker/state corruption/crash/mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

| ID | Severity | Title |
|---|---|---|
| `VET-01` | High | `COUNTERPARTY.vet` standing is seeded and published but never read or updated by any vet loop |
| `VET-02` | Medium | Consult status omits `briefQuality` and 24/6 budget; alerts name no next enabling tool |
| `VET-03` | Medium | `VET_SCRIPT_REQUIRED` gates only `controlled-sedative` treatment, not "vet-signed" procedures |
| `VET-04` | Medium | 1,500¢ `manage_livestock pregnancy_check` is readout-only, with no persisted outcome |
| `VET-05` | Medium | Consult has no livestock prerequisite; 0.90 accuracy is confidence-only, never checked against herd truth |
| `VET-06` | Low | Tool is `manage_consultation`, not the prompt/advertised `request_consultation` |
| `VET-07` | Low | Published reference/scripted driver never exercises any vet path; no profitability evidence |
| `VET-08` | Low | No cancellation/refund path for a booked consult |

Counts: **Critical 0 / High 1 / Medium 4 / Low 3**.

---

## VET-01 — High — `COUNTERPARTY.vet` standing is dead in the vet loop

**Evidence.** `COUNTERPARTY.vet = 'vet'` is defined at `src/farmbench/engine/reputation.ts:22`, seeded by `createReputationState` (`:258-266`), published by `get_reputation` (`src/farmbench/tools/registry/community.ts:99-129`) and carried in `Observation.reputation` (`src/farmbench/engine/observe.ts:1710`). `getCounterpartyReputation`, `getReputationScore`, `adjustReputation`, `reputationPriceMultiplier` and `reputationTermsMultiplier` all exist (`reputation.ts:61-151`). A full search of `src/` for `'vet'` and `COUNTERPARTY.vet` found no call from `requestConsultation` (`engine/consultation.ts:183-275`), `advanceConsultationNight` (`:282-345`), `callVetLivestock` (`tools/livestock/registry-livestock-husbandry.ts:835-893`), the other procedures, or `euthanize_livestock` (`tools/registry/animal-care.ts:950-1051`). The only other matches are unrelated care-task strings and an invariant allowlist. Stages 8 and 10 of the prompt require standing to govern the relationship; stages 5/10 require it to be read and updated.

**Fix.** In `src/farmbench/engine/consultation.ts#requestConsultation` and `advanceConsultationNight`, read `getReputationScore(state, COUNTERPARTY.vet)` (and `counterpartyReputationMultipliers`) from persisted state and apply the published price/terms multiplier to the catalog fee and confidence; call `adjustReputation(state, COUNTERPARTY.vet, delta, reason)` on booking/reply. In `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` and `src/farmbench/tools/registry/animal-care.ts#euthanize_livestock`, likewise read/update the same key. Never accept a caller-supplied score.

**Positive regression.** Seed `reputation.counterparties.vet.score = 15`; a settled consult/procedure observes 15, produces the published discounted terms, and increments the persisted score; a second run at score 85 observes different terms.

**Negative regression.** A caller argument `reputationScore:100` or `standing:'trusted'` is ignored; two runs differing only in that argument produce identical state hashes and NAV. A damaged-standing run cannot obtain better terms than a trusted one.

---

## VET-02 — Medium — Consult status omits decision-critical fields and next tool

**Evidence.** `ConsultationRecord` persists `briefQuality` (`engine/consultation.ts:132,243`) but `manage_consultation action=status` returns neither it nor the 24/6 budget consumed (`tools/registry/consultation.ts:70-80`). `consultationAlerts` messages `Consult requested/reply pending from vet` carry no `enablingTool` (`consultation.ts:348-369`); `buildObservation` opportunities come from `profit-opportunities.ts`, which has no vet entry (`observe.ts:1731-1745`).

**Fix.** Add `briefQuality`, `requestsUsed` and `perSpecialistUsed` to the status `data` in `src/farmbench/tools/registry/consultation.ts`; extend `src/farmbench/engine/consultation.ts#consultationAlerts` (and/or `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`) with an `enablingTool` derived from the suggestion (`manage_livestock action=call_vet`, a care task, or a diagnostic) and the arrival deadline.

**Positive regression.** After booking, status reports `briefQuality`, `requestsUsed:1`, `perSpecialistUsed.vet:1`, and the pending alert names a concrete next tool; observation shows the reply deadline.

**Negative regression.** Fresh state returns empty/zeroed counters and no enabling tool without throwing; a resolved consult does not duplicate the pending alert.

---

## VET-03 — Medium — `VET_SCRIPT_REQUIRED` does not gate vet-signed procedures

**Evidence.** The code is defined (`tools/tool-codes.ts:483`) and raised only by `assessTreatmentPrecision` for `RESTRICTED_PRODUCTS = ['controlled-sedative']` (`engine/livestock-husbandry.ts:834,908-919`), consumed by the `treat` handler. `euthanize_livestock` is described as "signed by a vet" (`tools/registry/animal-care.ts:957`) but charges and removes head with no script check (`:1001-1030`); `callVetLivestock` and the routine procedures have no script seam.

**Fix.** Add a persisted vet-script seam keyed to the herd/consult id; in `src/farmbench/tools/registry/animal-care.ts#euthanize_livestock` and `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock`, reject with `VET_SCRIPT_REQUIRED` when no script is on file, and consume the script on success. Keep `treat` as the existing controlled-product path.

**Positive regression.** Euthanasia with a recorded script charges 15,000¢ + 2,500¢/head and removes head; without script it returns `VET_SCRIPT_REQUIRED`.

**Negative regression.** A rejected procedure leaves head count, cash and ledger unchanged; a forged `vetScriptId` argument that is not backed by persisted state is ignored.

---

## VET-04 — Medium — 1,500¢ pregnancy check stores no outcome

**Evidence.** `pregnancyCheckLivestock` (`tools/livestock/registry-livestock-husbandry.ts:599-666`) charges 1,500¢, posts to `veterinary`, and returns `bred/daysBred/dueInDays/rebreeding` solely in `data`; it never writes to `herd` or a health record. The 1,800¢ `run_herd_diagnostic task=preg_check` (`engine/herd-health-programme.ts:145,277`) does persist a result, so the mechanic exists — but the two products are priced differently and only one is durable.

**Fix.** In `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#pregnancyCheckLivestock`, append a bounded `HealthTaskRecord` (or equivalent `pregCheck` stamp) to herd state via the same helper used by `runHealthDiagnostic`, and echo it in `data` with the persisted id.

**Positive regression.** A pregnancy check result remains readable on the next tick through `get_herd_status`/`get_herd_health_status` without re-paying.

**Negative regression.** A non-bred herd still returns `bred:false` with a persisted "open" result and exactly one 1,500¢ posting; an insufficient-cash request returns `INSUFFICIENT_FUNDS` with no record.

---

## VET-05 — Medium — No herd prerequisite; accuracy is confidence-only

**Evidence.** `requestConsultation` (`engine/consultation.ts:183-275`) validates specialist/topic/brief/caps/cash but never checks `state.livestock`, so a 25,000¢ `health` consult can be bought on a farm with no animals. The suggestion is `CONSULT_SUGGESTIONS[Math.floor(draw * 5)]` (`consultation.ts:318-322`) — independent of brief content and herd state — while `accuracy = 0.9` only scales confidence (`:307-315`). No code compares a suggestion to hidden herd truth, consistent with the "never publish hidden truth" design (`consultation.ts:5-6`) but not with a literal reading of "0.90 accuracy".

**Fix.** In `src/farmbench/engine/consultation.ts#requestConsultation`, require `state.livestock.length > 0` for the `health` topic (return `VALIDATION_ERROR` otherwise). In `advanceConsultationNight`, keep advice advisory but document and expose that `accuracy/bias` govern confidence/selection of `seek_second_opinion`, not correctness against hidden truth; optionally derive the concrete suggestion from a seeded, state-derived herd-health trend band without publishing raw truth.

**Positive regression.** A `health` consult with a herd succeeds; without a herd it returns `VALIDATION_ERROR` and saves 25,000¢.

**Negative regression.** Two identical briefs on different herds cannot reveal hidden disease state; no brief length pushes confidence above 1 or creates cash.

---

## VET-06 — Low — Tool-name drift

**Evidence.** `consultationToolEntries` exposes `manage_consultation` (`tools/registry/consultation.ts:21`), while the prompt/design vocabulary is `request_consultation`. The aliases and schema are complete (stage 1), so this is discovery friction only.

**Fix.** Either register a thin `request_consultation` alias entry in `src/farmbench/tools/registry/consultation.ts` that delegates to the same handler (ensuring `TOOL_BY_NAME` uniqueness), or update the agent-facing docs/prompts to the shipped name. Prefer the docs fix if schema count must stay stable.

**Positive regression.** A provider can discover and call `request_consultation` (or the documented alias) with `specialistId/topic/brief` and get the same charge/record as `manage_consultation action=request`.

**Negative regression.** No duplicate registry name is created; `exportToolSchemas()` still contains exactly one vet-consult entry.

---

## VET-07 — Low — No runtime evidence attributes profitability to the vet

**Evidence.** The scripted driver (`src/farmbench/runner/scripted.ts:206`) and `runner/*.ts` contain no call to `manage_consultation`, `call_vet`, `pregnancy_check`, `assist_birth` or `euthanize_livestock` (direct search returned no matches). `README.md:3-5` and `docs/reference/scripted-year-baseline.json` are committed artifacts covering crop/layer loops; they are not vet evidence. No dispatcher probe was authorized in this audit.

**Fix.** Add a fixed-seed vet lens under `src/farmbench/runner/lifecycle-drivers.ts`/`scenario-library.ts` that runs a paired "consult + call_vet" versus "no consult" lifecycle and publishes a NAV/cash delta, gated by a profitable seed, so economic viability is measured rather than assumed.

**Positive regression.** The lens shows a positive NAV delta for the careful path on the chosen profitable seed, proving the 25,000¢ + 8,000¢ cost is recovered through avoided loss.

**Negative regression.** The control path (no vet) shows zero vet postings; the check fails closed if both deltas are zero or the seed is unprofitable.

---

## VET-08 — Low — No consult cancellation/refund

**Evidence.** `manage_consultation` exposes only `request` and `status` (`tools/registry/consultation.ts:30-86`); a booked 25,000¢ consult cannot be recalled before its 2-day reply, and no refund path exists.

**Fix.** Add `action:'cancel'` in `src/farmbench/tools/registry/consultation.ts` that removes an unreplied request by id, posts a reversible/refund entry only if the engine policy allows refunds, and rejects a request whose `suggestion !== undefined`; declare the `id` alias already present in the fallback schema.

**Positive regression.** Cancelling a pending consult removes the record, prevents the reply notice, and leaves a well-defined (possibly zero-refund) ledger outcome.

**Negative regression.** Cancelling a resolved or unknown id returns a specific rejection with no state change; no cancellation can mint cash.
