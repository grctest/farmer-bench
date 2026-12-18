# Findings and fixes – Veterinarian (`vet`)

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only audit: no runtime probe, test, check chain or live model provider was run. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**. The ids below (`VET-101` …) are new and deliberately distinct from the historical `VET-01` … `VET-08` ids in committed tests.

Counts: **Critical 0 · High 4 · Medium 8 · Low 10**.

---

## VET-101 – Vet consultation advice is independent of herd state and brief content (High)

- **Evidence (source-verified):** `src/farmbench/engine/consultation.ts#advanceConsultationNight` (l.593-788) computes `skill = specialist.accuracy * request.briefQuality` (l.621), `confidence` from `skill - bias + (draw - 0.5) * 0.2` (l.623-631) and a suggestion from the same `draw` (l.635-641). The draw is `uniform(seed, 'consult.reliability', clock.day, \`reply:${request.id}\`, 0)` (l.614-620). No herd, health, disease, quarantine or brief token is read. `briefQuality` is `clamp(0.6 + trimmed.length / 200, 0.5, 1)` (l.495-497); the brief text is only stored and deduped (l.433, l.511).
- **Impact:** the advertised `accuracy: 0.9` never meets an outcome to be accurate about. `P(suggestion | herd) = P(suggestion)`, so the 25,000¢ reply carries zero mutual information about the herd. For the `health` topic every non-verification suggestion maps to the same `call_vet` action anyway (`consultEnablingTool` l.1186-1199), so the reply cannot change a well-informed decision. An 80-character filler brief earns maximum `briefQuality`.
- **Fix:** `src/farmbench/engine/consultation.ts#advanceConsultationNight` – derive a bounded herd signal (e.g. worst `healthPct` band, `disease !== undefined`, `disease.quarantined`, `quarantineUntilDay`, active withdrawal, `clinicalSick`) from `state.livestock` and fold it into both `confidence` and the suggestion choice while keeping the published accuracy/bias as the noise model; persist the bounded basis on `ConsultationRecord` (new field, e.g. `stateBasis`) instead of the raw pathogen. In `requestConsultation`, replace the length-only `briefQuality` with a content-aware score that counts distinct named herd/field/symptom tokens (still capped at 1, still never exceeding published accuracy).
- **Positive regression:** across a fixed seed set, a vet consult on a herd with an active disease is statistically more likely to suggest `treat`/`investigate` than one on a healthy herd, and a substantive brief scores above a filler brief of the same length.
- **Negative regression:** a padded 500-character filler brief cannot raise `briefQuality` above a substantive brief, no reply exposes an exact pathogen or health value, and a healthy-herd reply remains in the closed suggestion set.

---

## VET-102 – `request_consultation` is provider-visible but rejected at the dispatcher boundary (High)

- **Evidence (source-verified):** `src/farmbench/tools/registry/consultation.ts#consultationAliasToolEntries` (l.427-444) registers the alias (spread into `ALIAS_TOOL_ENTRIES` at `src/farmbench/tools/registry.ts` l.948-951, exported by `providerVisibleTools`/`exportToolSchemas` l.968-970, l.1157-1171). At dispatch, `src/farmbench/runner/tool-validation.ts#validateToolArgs` (l.290, l.317) runs `#unsupportedToolArgs` (l.134-160) against `handlerArgSurfaceFor('request_consultation')` (`src/farmbench/tools/input-schema-fallbacks.ts` l.680-698). There is no `request_consultation` row in `TOOL_ARG_KEYS_BY_NAME` (l.297-325) and no `AUDITED_TOOL_ARG_KEYS` entry (l.363+ has only `manage_consultation` at l.597-604), so the surface is the common vocabulary (l.1199-1357), which lacks `specialistId`, `topic`, `brief` and `requestKey`. Those keys are declared by the alias schema (copied from the canonical hand-written schema, l.67-163), so they are classified `unsupportedArgs` and the call is rejected with `VALIDATION_ERROR` before the handler. The committed test `tests/consultation-alias.test.ts` (l.54-65) calls `tool.invoke` directly, so it never exercises this boundary.
- **Impact:** the advertised alias cannot book a consultation with the documented arguments. Only `manage_consultation` works.
- **Fix:** `src/farmbench/tools/input-schema-fallbacks.ts` – add a `request_consultation` entry to `TOOL_ARG_KEYS_BY_NAME` (or an `AUDITED_TOOL_ARG_KEYS` row marking `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`, `requestKey`/`key` as honoured). Also build the alias from the processed canonical tool (`TOOL_REGISTRY`) rather than the raw `consultationToolEntries` tool so it inherits `validationInputSchema` and the required-argument clauses.
- **Positive regression:** a dispatcher call to `request_consultation` with `{ specialistId: 'vet', topic: 'health', brief: <13+ chars> }` returns `OK` and appends exactly one consultation.
- **Negative regression:** an unknown argument on the alias still returns `VALIDATION_ERROR` with `unsupportedArgs`, and `request_consultation` still forces `action=request` (a caller `action=cancel` cannot cancel).

---

## VET-103 – Restricted-product treatment gate trusts a caller-supplied `vetScriptId` (High)

- **Evidence (source-verified):** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` reads `vetScriptId|vet_script_id` from the caller (l.1013-1014) and passes it into `assessTreatmentPrecision` (l.1032). `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` only checks that the string is non-empty for `RESTRICTED_PRODUCTS` (`controlled-sedative`, l.1098, l.1244-1256); it never resolves `extendedSystems.vetScripts` (`#vetScriptFor` l.1130-1143). The supplied id is persisted into `precisionRecord` (l.1128) as if it were evidence.
- **Impact:** a controlled sedative can be handled with a forged script id and no issued script, defeating the `VET_SCRIPT_REQUIRED` compliance gate.
- **Fix:** `registry-livestock-husbandry.ts#treatLivestock` – resolve `vetScriptFor(state, herd.id, 'vet_visit')` (or add a `treatment` kind to `VetScriptState` and resolve that), pass the *resolved id* to `assessTreatmentPrecision`, and echo any caller-supplied id in `ignoredArgs`. In `livestock-husbandry.ts#assessTreatmentPrecision`, accept a resolved script object rather than a free string.
- **Positive regression:** treating a controlled sedative with a live issued script succeeds and records the resolved script id.
- **Negative regression:** treating the same product with `vetScriptId: 'forged'` and no persisted script returns `VET_SCRIPT_REQUIRED` without recording a treatment or posting cash.

---

## VET-104 – `call_vet` erases reportable-disease standstill and control-zone orders (High)

- **Evidence (source-verified):** `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (l.240-265) stores the reportable order as `herd.disease = { pathogen, severity, daysRemaining, quarantined: true, controlZoneMiles?, standstillRadiusMiles? }`. `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (l.70-74) calls `clearHerdDisease`, which removes the whole `disease` object (`livestock-disease.ts` l.392-396). The sale gate's control-zone radius is read from that same object (`livestock-sale-gate.ts` l.593-602), so a vet call also removes the zone for other herds.
- **Impact:** an 8,000¢ vet call (plus an 8,000¢ script) erases an HPAI/ASF standstill or control zone with no regulatory record, fine or approval. The report's chain-audit record remains but is no longer backed by state.
- **Fix:** `src/farmbench/engine/livestock-disease.ts#clearHerdDisease` (or the caller `call-vet.ts`) – preserve reportable-order fields when `isNotifiablePathogen(pathogen)` or `controlZoneMiles` is set (e.g. clear severity/prevalence but keep `quarantined`, `daysRemaining` and the zone), and return a distinct code such as `REPORTABLE_ORDER_ACTIVE` naming the regulatory closure path. Ordinary endemic disease keeps the current clear.
- **Positive regression:** `call_vet` on a herd carrying an HPAI control-zone order leaves the order and control zone intact (or is refused), and the sale gate still blocks.
- **Negative regression:** `call_vet` on a herd with an ordinary respiratory infection still clears it and adds +10 health.

---

## VET-105 – No vet-domain consumer for the reply; a low-confidence vet reply can never be "cleared" by a second opinion (Medium)

- **Evidence (source-verified):** the only consumers of `suggestion` are `consultEnablingTool` (l.1186), the reputation delta (l.765-786), retention priority (l.327-364) and alerts (l.1481-1500). `resolveSecondOpinion` (l.1084-1177) sets `cleared` only when `(actionable(target) || conflictHeld) && actionable(second)` (l.1119-1136). A vet `seek_second_opinion` can only arise from `confidence < 0.6` (l.638-641; the vet has no conflict redirect), so `actionable(target)` is false and `conflictHeld` is false: `cleared` is always false. No vet gate reads `secondOpinion` anyway.
- **Impact:** the advertised recovery for a verification-advising reply is inconsequential for the vet; the 25,000¢ reply is advisory with no downstream gate.
- **Fix:** `src/farmbench/engine/consultation.ts#resolveSecondOpinion` – treat a verification-advising target (`suggestion === 'seek_second_opinion'`) as eligible when the second reply is actionable, regardless of the target's confidence. Add a `vetAdviceFor` read (mirroring `unionRepLabourAdvice` l.1247-1284) and consume it in `consultEnablingTool`/alerts; do not add a hard `call_vet` block.
- **Positive regression:** a vet reply with `seek_second_opinion` at confidence < 0.6 plus a second actionable vet reply produces `secondOpinion.cleared === true` with both source ids.
- **Negative regression:** resolving twice still returns `PRECONDITION_FAILED`, and a reply that did not advise verification is unchanged.

---

## VET-106 – The next-tool hint ignores the vet suggestion (Medium)

- **Evidence (source-verified):** `src/farmbench/engine/consultation.ts#consultEnablingTool` (l.1186-1199) returns `manage_livestock action=call_vet` for **every** `health` topic before matching the suggestion (l.1187). So `seek_second_opinion` names `call_vet` instead of `manage_consultation action=resolve_second_opinion`, and `no_action` names `call_vet` instead of `none`. The committed test only asserts the pending case (`contractors-veterinarian.test.ts` l.203-207).
- **Impact:** the observation points a vet reply at the wrong tool; a `no_action` reply can prompt a paid vet call for a herd the vet just declined to treat.
- **Fix:** `consultation.ts#consultEnablingTool` – for the health topic match the suggestion first: `seek_second_opinion → 'manage_consultation action=resolve_second_opinion'`, `no_action → 'none'` (or `get_herd_status`), `treat|investigate|change_plan → 'manage_livestock action=call_vet'` (optionally `pregnancy_check` for `investigate`).
- **Positive regression:** a resolved vet reply with `seek_second_opinion` yields the resolve tool in the alert and in `manage_consultation status`.
- **Negative regression:** a pending consult still yields `manage_livestock action=call_vet` (the VET-02 expectation), and the non-health mappings (`spray_field`, etc.) are unchanged.

---

## VET-107 – Stale resolved vet advice never raises an expiry alert (Medium)

- **Evidence (source-verified):** `consultation.ts#consultationAlerts` builds the expired list only for `specialistId === 'union_rep'` (l.1501-1519). A resolved vet reply past `expiresYearIndex/Day` (arrival + 90 days, l.498) drops out of the advice list when `consultationIsFresh` turns false (l.1481-1486) and nothing replaces it. This is the documented S-03 caveat.
- **Impact:** an agent cannot see that its vet advice lapsed; only the union-rep path warns.
- **Fix:** `consultation.ts#consultationAlerts` – remove the `union_rep` filter (or include `vet`), keeping `CONSULT_REPLY_EXPIRED` and the `manage_consultation action=request` hint.
- **Positive regression:** a resolved vet reply on day `expiry + 1` produces an `expired` alert and no `ready` alert.
- **Negative regression:** a fresh resolved reply produces exactly one `ready` alert.

---

## VET-108 – Cancelling a due-but-unresolved consult silently forfeits the fee (Medium)

- **Evidence (source-verified):** `consultation.ts#cancelConsultation` sets `arrived = now >= arrivalYearIndex*365 + arrivalDay` (l.1541-1542). Before the Night resolver runs, on the arrival day itself, `arrived` is already true, so the fee is forfeited (l.1565-1576) with only a notice (l.1593-1603) and a −1 vet standing hit (l.1606-1614) that the tool description does not mention. This is the documented S-04 caveat.
- **Impact:** an agent may cancel on the reply day expecting a refund (the description says "before arrival") and lose 25,000¢ without confirmation.
- **Fix:** `consultation.ts#cancelConsultation` – distinguish `replyDelivered` from `arrivalDayDue`; if the reply is due but unresolved, return `PRECONDITION_FAILED` with `{ forfeitCents, enablingTool: 'manage_consultation action=cancel', confirm: true }` unless an explicit `confirm` argument is supplied. Add the standing consequence to the tool description (`registry/consultation.ts` l.164-165).
- **Positive regression:** cancelling on the arrival day without `confirm` changes nothing and reports the forfeiture amount; with `confirm` it forfeits exactly once.
- **Negative regression:** cancelling the day before arrival still refunds in full and removes the record.

---

## VET-109 – The `manage_livestock` action vocabulary is undisclosed and `MANAGE_LIVESTOCK_ACTIONS` is dead (Medium)

- **Evidence (source-verified):** `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (l.3596-3629, includes `call_vet`, `pregnancy_check`, `assist_birth`, `pen_cleaning`) is imported nowhere (grep: one declaration only). The `manage_livestock` description (`livestock.ts` l.96-98) lists inspect, feed, water, collect, treat, sell, movement, report_disease, standstill_status, depopulate, minerals, colostrum, breed, reserves, growth_curve, shelter, microclimate, manage_feed_safety, parturition – not `call_vet`, `pregnancy_check`, `assist_birth`, `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, `pen_cleaning` or `dry_off`. The dispatch table still routes them (`registry-livestock-husbandry.ts` l.1586-1608).
- **Impact:** an agent cannot discover the vet procedures from the tool surface; only a paid consult hint or outside documentation names `call_vet`.
- **Fix:** `registry-livestock.ts` – use `MANAGE_LIVESTOCK_ACTIONS` to build the description (or publish it as an `actions` field in the result), adding the missing actions and their argument hints; or delete the dead constant and document the full action table in `livestock.ts`.
- **Positive regression:** the provider-visible `manage_livestock` description contains every dispatched action, including `call_vet` and `pregnancy_check`.
- **Negative regression:** an unknown action still returns the domain `VALIDATION_ERROR` and no action is dispatched twice.

---

## VET-110 – Two pregnancy-check authorities (1,500¢ exact/direct vs 1,800¢ noisy/programme) (Medium)

- **Evidence (source-verified):** `registry-livestock-husbandry.ts#pregnancyCheckLivestock` charges 1,500¢ (l.689-738) and records `preg_check` with the exact `bred ? 1 : 0` result via `recordHealthTaskOutcome` (l.720-726; `herd-health-programme.ts` l.164-206), bypassing the programme's due check, skill floor and `VET_ASSISTANT_CERTIFICATION`. `herd-health-programme.ts#runHealthDiagnostic` charges 1,800¢ (`HEALTH_TASKS.preg_check` l.31-36), requires a scheduled due task, skill 0.6 and the certificate (l.229-257), and records a **noisy** draw (`profile.diagnostic ? draw : …`, l.268-272).
- **Impact:** the cheaper, uncertified, exact-truth path dominates the paid programme task; the same `preg_check` record has two prices and two gate stacks.
- **Fix:** `registry-livestock-husbandry.ts#pregnancyCheckLivestock` – route through `runHealthDiagnostic(..., 'preg_check', ...)` with an explicit `allowEarly` policy (or require the scheduled task), or remove `preg_check` from `HEALTH_TASKS` and keep one direct authority. Publish one price.
- **Positive regression:** both paths return the same price and the same recorded result for the same herd.
- **Negative regression:** without a due task (or certificate) the programme path is refused, and no path records a result it did not measure.

---

## VET-111 – The first vet visit costs 16,000¢ at neutral standing, and one script covers many visits (Medium)

- **Evidence (source-verified):** `call_vet` charges 8,000¢ × standing (`call-vet.ts` l.21, l.45-69) but requires a `vet_visit` script (`livestock-husbandry.ts#vetScriptFor` l.1130-1143). `issue_vet_script` charges another 8,000¢ (`animal-care.ts` l.1555-1572). The script is valid 7 days (`VET_SCRIPT_VALID_DAYS` l.1123) and is never consumed, so it authorizes repeated `call_vet` calls (and one euthanasia with the other kind) during that window.
- **Impact:** the advertised 8,000¢ vet call is 16,000¢ the first time; the reusable script is an unbounded (within 7 days) authorization that the fee table does not reveal.
- **Fix:** `src/farmbench/engine/livestock/call-vet.ts` – include `scriptId` and a `totalVisitCostCents` in the result data, and document the script fee in both tool descriptions. If one script per visit is intended, consume/mark the script on use in `call-vet.ts` and `animal-care.ts#euthanize_livestock`; otherwise keep the "on file" semantics and say so.
- **Positive regression:** the `call_vet` result reports the script fee and total first-visit cost, and the docs agree.
- **Negative regression:** a second `call_vet` within the script window either charges only the visit fee (reusable design) or returns `VET_SCRIPT_REQUIRED` after consumption – one behaviour is chosen and tested, not both.

---

## VET-112 – Disease/quarantine recovery hints name tools that cannot clear it (Medium)

- **Evidence (source-verified):** `livestock-sale-gate.ts#livestockSaleEnablingTool` maps `QUARANTINE_BLOCK` to `manage_livestock action:standstill_status` (l.124-137), which is a read (`registry-livestock-followups.ts` l.537-549 → `livestock-reportable.ts#standstillStatus` l.281-305 reports but clears nothing). The observation `herdCare` row always attaches `husbandry_task` as the enabling tool for any care issue, including disease (`observe-views.ts` l.4569, l.4762-4818). `husbandry_task task=vet` adds +5 health but does not clear disease (`care.ts` l.117-123; `recordCareTask` l.515-592). Neither hint names `call_vet` or `issue_vet_script`.
- **Impact:** an agent with a diseased herd is pointed at a dead-end (or a weaker service) and may never find the clearing action.
- **Fix:** `livestock-sale-gate.ts#livestockSaleEnablingTool` – when the block source is `herd.disease?.quarantined`, return `manage_livestock action:call_vet` (with `issue_vet_script` as the prerequisite); for `quarantineUntilDay`/material-vector episodes return the waiting status read. `observe-views.ts` – choose `call_vet` for a herd with `disease !== undefined` (or `issue_vet_script`), `husbandry_task` otherwise.
- **Positive regression:** a herd with a disease quarantine publishes `call_vet`/`issue_vet_script` as the enabling path in both the sale-gate refusal and the observation row.
- **Negative regression:** a herd with only feed/bedding due still publishes `husbandry_task`, and a herd in bought-in quarantine is told to wait, not to call the vet.

---

## VET-113 – Discovery surface: the vet is omitted from the consult description, a second 25,000¢ vet advice product exists, and the guided catalog has no vet entry (Low)

- **Evidence (source-verified):** `registry/consultation.ts` description (l.164-165) names lawyer, accountant, crop, union rep and nutritionist but not the vet, while status lists it (l.226-237). `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` has a separate `herd_veterinarian` source (l.82-91) with the same 25,000¢ fee, 0.90 accuracy/0.04 bias and a 1-day lag, reachable through `get_advice`. **Committed-artifact:** `src/_astro/src/game/action-catalog.ts` contains no vet/consult/`call_vet`/`pregnancy_check` entry.
- **Impact:** an agent searching for "vet" may land on the advice source instead of the specialist, and the guided UI never surfaces either the consult or the vet call.
- **Fix:** `registry/consultation.ts` description – add the vet line (25,000¢, 2-day lag, 0.90/0.04, no conflict, health topic only) and its procedure hand-off; `info-network.ts`/`get_advice` description – add a disambiguation line between the 1-day advice source and the 2-day specialist; add the consult and `call_vet` entries to the guided action catalog.
- **Positive regression:** the provider-visible consult description contains `Vet` and the two vet information products each state their lag.
- **Negative regression:** `SPECIALISTS` still has exactly one `vet` entry and no tool is registered twice.

---

## VET-114 – `vetStanding.price` is the inverse of the multiplier applied to the fee (Low)

- **Evidence (source-verified):** `consultation.ts#vetConsultStanding` (l.1648-1654) returns `counterpartyReputationMultipliers` → `price = reputationPriceMultiplier(score)` (`reputation.ts` l.180-190, l.103-106), which rises with standing. The consult fee uses `reputationServiceFeeMultiplier(score) = 2 - price` (l.465-474; `reputation.ts` l.119-121), which falls with standing. At score 100 status says `price 1.05` while the fee is 23,750¢ (0.95×).
- **Impact:** an agent optimizing from the readout will expect the opposite price movement.
- **Fix:** `consultation.ts#vetConsultStanding` – return an explicit `serviceFee` (and keep `price` if needed for sale-side symmetry), and publish it as `vetStanding.serviceFee` in `manage_consultation status`.
- **Positive regression:** score 100 yields `serviceFee 0.95` and the actual 23,750¢ charge; score 0 yields 1.05 / 26,250¢.
- **Negative regression:** neutral score 50 still yields 1.0 / 25,000¢.

---

## VET-115 – The 8,000¢ vet-visit fee is duplicated as a private constant (Low)

- **Evidence (source-verified):** `src/farmbench/engine/livestock/call-vet.ts` declares `const FEE_CENTS = 8000` (l.21) while `src/farmbench/engine/livestock-husbandry.ts#VET_VISIT_FEE_CENTS` publishes 8,000 (l.1125) and the script handler uses that constant (`animal-care.ts` l.1556).
- **Impact:** changing the published fee would not move `call_vet`, so the script fee and the visit fee could drift.
- **Fix:** `call-vet.ts` – import and use `VET_VISIT_FEE_CENTS` (the module already imports `vetScriptFor` from `livestock-husbandry.ts`, so no new dependency edge), and delete `FEE_CENTS`.
- **Positive regression:** editing `VET_VISIT_FEE_CENTS` changes both the script charge and the `call_vet` charge.
- **Negative regression:** the fee remains 8,000¢ at neutral standing and the cash/ledger invariant still holds.

---

## VET-116 – Vet-script bookkeeping drift: duplicated cap, unvalidated herd, unwritten `sourceId` (Low)

- **Evidence (source-verified):** `MAX_VET_SCRIPTS = 24` is private in `livestock-husbandry.ts` (l.1127) and repeated as a literal `24` in `invariants-livestock.ts` (l.519). The invariant validates id/herd string/dates (l.523-535) but never checks that `script.herdId` names an existing herd. `VetScriptState.sourceId` is documented as "for example a settled vet consultation" (l.1118-1119) but `issueVetScriptForState` is called without it (`animal-care.ts` l.1573-1577), and nothing reads it.
- **Impact:** cap drift can reject or admit scripts inconsistently; a script can point at a removed herd; the promised consult→script link does not exist.
- **Fix:** `livestock-husbandry.ts` – export `MAX_VET_SCRIPTS`; `invariants-livestock.ts` – import it, require `script.herdId` to exist in `state.livestock`, and validate `sourceId` when present; `animal-care.ts#issue_vet_script` – accept an optional resolved consultation id and write it, or delete the field and its documentation.
- **Positive regression:** a script naming a removed herd fails the invariant, and a script issued after a vet consult carries the consult id.
- **Negative regression:** a valid script for a live herd passes and the cap remains 24.

---

## VET-117 – Re-issuing the same script id on the same day charges twice (Low)

- **Evidence (source-verified):** `animal-care.ts#issue_vet_script` charges 8,000¢ (l.1555-1572) before `issueVetScriptForState`, which computes the same id `VETS-<year>-<day>-<herd>-<kind>` and replaces the existing record (`livestock-husbandry.ts` l.1157-1175). A second call in another round pays again for one identical script.
- **Impact:** a 8,000¢ paid no-op, and no extension of validity.
- **Fix:** `animal-care.ts#issue_vet_script` – when `vetScriptFor(state, herdId, kind)` is live, refuse with `PRECONDITION_FAILED` and `{ existingScript, validThroughDay }`, or extend validity deliberately; never charge for a replacement.
- **Positive regression:** a second call on the same day returns the refusal and posts nothing.
- **Negative regression:** after the script expires, a new issue charges once and creates a fresh record.

---

## VET-118 – `call_vet` checks the script before the healthy-herd refusal (Low)

- **Evidence (source-verified):** `call-vet.ts` returns `VET_SCRIPT_REQUIRED` (l.31-37) before the healthy-herd refusal (l.38-44). An agent can therefore buy an 8,000¢ script and then be refused because `healthPct >= 100 && disease === undefined`. The refusal also means a herd at 100 health with a non-disease block (bought-in quarantine, clinical-sick flag, withdrawal) cannot reach the vet at all – which is harmless for state (the vet would not clear those) but misleading, because the refusal says "already at full health".
- **Impact:** avoidable spend on a script for an ineligible herd and a confusing error order.
- **Fix:** `src/farmbench/engine/livestock/call-vet.ts` – compute herd eligibility first and return the healthy refusal before the script gate; include `healthPct`, `disease` and `otherBlocks` (quarantine/withdrawal/clinical) in the refusal data. Keep the script pointer only for eligible herds.
- **Positive regression:** a healthy herd with no script returns the healthy-herd `VALIDATION_ERROR`, not `VET_SCRIPT_REQUIRED`, and no script needs to be bought.
- **Negative regression:** a diseased herd with no script still returns `VET_SCRIPT_REQUIRED` with `enablingTool: issue_vet_script`, and a diseased herd with a live script still heals.

---

## VET-119 – Year-end booking cliff returns a generic validation error (Low)

- **Evidence (source-verified):** `consultation.ts` l.482-494 rejects any reply whose `arrival.yearIndex > clock.yearIndex` with `VALIDATION_ERROR` and a reason. With `lagDays = 2`, no consult can be booked on days 364-365, and a booking on day 363 resolves at the Night of day 365 with no remaining agent round – effectively day 362 is the last useful booking. The guard conflates "crosses New Year" with "outside the run horizon", which is only true for a 365-day attempt.
- **Impact:** an agent loses the last days without a specific code, and a multi-year run would still reject every year-end booking.
- **Fix:** `consultation.ts#requestConsultation` – thread the run horizon into the call (or accept an optional horizon argument from the dispatcher context) and reject only when the arrival absolute day exceeds it; return a specific registered code such as `REPLY_OUTSIDE_HORIZON` with `lastBookableDay`.
- **Positive regression:** in a 365-day run, a day-364 booking is refused with the specific code and last bookable day; in a multi-year run it is accepted.
- **Negative regression:** a normal mid-season booking is unchanged.

---

## VET-120 – The `request_consultation` alias schema bypasses registry canonicalization (Low)

- **Evidence (source-verified):** `consultationAliasToolEntries` copies the raw `consultationToolEntries` tool (`registry/consultation.ts` l.415-444); `TOOL_REGISTRY` applies `canonicalizeProviderSchema`/`withDeclaredRequiredArgs`/`aliasExpandedSchema` only to entries inside the registry (`registry.ts` l.853-904), while aliases are appended afterwards (l.948-951). The alias therefore exposes the raw property table and has no `validationInputSchema`, so `validateToolArgs` falls back to the raw `inputSchema` (l.290).
- **Impact:** schema drift between two names for the same handler; future canonical schema changes will not reach the alias.
- **Fix:** `registry.ts` – resolve each alias's canonical tool from `TOOL_REGISTRY` (by `resolveToolName`) and copy its `inputSchema`/`validationInputSchema` instead of the raw entry.
- **Positive regression:** `request_consultation`'s provider schema equals the canonicalized `manage_consultation` property table (modulo the forced action).
- **Negative regression:** the alias still forces `action=request` and still rejects unknown keys.

---

## VET-121 – Care `vet` (15,000¢/+5) is dominated by `call_vet` (8,000¢/+10, clears disease) (Low)

- **Evidence (source-verified):** `care.ts#CARE_TASK_SPECS.vet` (l.117-123) is 15,000¢, 2 h, +5 health, posted to `veterinary` (`CARE_EXPENSE_ACCOUNTS` l.185). `call-vet.ts` charges 8,000¢ × standing, +10 health and clears disease, with no crew hours. The consult fee posts to `professional_fees` (25,000¢). Three vet products sit in three price/account regimes.
- **Impact:** an agent choosing the care task pays nearly twice for half the health effect; the price list is internally inconsistent.
- **Fix:** `care.ts#CARE_TASK_SPECS.vet` – re-price to the same 8,000¢/10-health authority or explicitly document it as a scheduled preventive visit distinct from the emergency call, and cross-link both descriptions (`husbandry_task` vs `manage_livestock action=call_vet`). Consider one shared `vetVisitFeeCents` helper for script, visit and care.
- **Positive regression:** the two vet visit prices are consistent or the distinction is stated in both tool descriptions.
- **Negative regression:** no path charges twice for one visit.

---

## VET-122 – `consult_union_rep` is absent from the information-domain tool slice (Low)

- **Evidence (source-verified):** `registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (l.221-229) lists `manage_consultation` and `request_consultation` but not `consult_union_rep`, although it is a consultation tool registered at order 92.65 (`registry/consultation.ts` l.358-412).
- **Impact:** the prompt's information-tool slice may hide the union-rep shortcut even though it is the same consultation domain.
- **Fix:** `registry.ts` – add `consult_union_rep` to `INFORMATION_DOMAIN_TOOL_NAMES`.
- **Positive regression:** the information slice contains all three consultation tool names.
- **Negative regression:** no other tool moves and the registry order is unchanged.
