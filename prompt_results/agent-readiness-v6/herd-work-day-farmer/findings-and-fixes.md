# Findings and fixes — herd-work-day farmer (54)

Severity per prompt §6. Proposals only; regressions proposed, not run.

## HW-A — High — Vaccine efficacy never recovers; 10 excursion nights permanently zero it; no fridge tool
- Evidence: `vaccineEfficacy=max(0,1−0.1×excursions)` (`engine/vaccine-efficacy.ts:6-9`); excursions only increment (`engine/herd-work.ts:578-580`); no reset/new-stock action in `herdWorkToolEntries` (`tools/registry/herd-work.ts:88-244`); fridge alert enablingTool=`manage_herd_work` (`herd-work.ts:634-643`) which cannot restore power.
- Fix: add decay/reset — e.g. excursions decay when powered (or efficacy recomputed from trailing excursions), plus a `manage_herd_work action=fridge_service`/new-stock reset charging a fee; point fridge alert at `get_power_status`/`refuel_generator`. Symbols: `vaccine-efficacy.ts#vaccineEfficacy`, `herd-work.ts#checkVaccineFridge/#herdWorkAlerts`, `tools/registry/herd-work.ts#herdWorkToolEntries`.
- Regression (+): after power restored 5 nights (or service bought), efficacy returns toward 1 and diagnostic vaccinate can succeed. (−): continuous outage → excursions still accumulate, efficacy still falls to 0.

## HW-01 — Medium — Booking posts fee with no scheduler work order/activation (still open)
- Evidence: `scheduleHerdWorkDay` appends session+ledger only (`engine/herd-work.ts:258-326`); no scheduler/order creation in trace; completion via direct call + `herdWorkCompletionGate` (`:232-255`).
- Fix: create a scheduler work order at booking (binding crew hours at due phase) with `activate_work_order` recovery, or refund/reschedule on `CAPACITY_EXCEEDED/NO_OPERATOR` completion failure. Symbols: `herd-work.ts#scheduleHerdWorkDay/#herdWorkCompletionGate`.
- Regression (+): booked weigh appears in `get_work_orders`, activation binds stockperson crew, completion consumes order. (−): booking with no crew → completion stays queued with actionable alert, fee not stranded (refund-on-cancel path).

## HW-C — Medium — Weigh completes for missing herd; stamps adult defaults as measured weight
- Evidence: no herd-exists check in `runWeighSession` (`engine/herd-work.ts:329-405`, contrast trim `:422`/drench `:467`); fallback `DEFAULT_CULL_WEIGHT_KG[species]` adult weights (`livestock-breeding.ts:114-122`) ×0.97–1.03 stamped to `avgWeightKg` (`:351-356`), thereafter consumed as measured (tick condition `livestock-tick-helpers.ts:290-293`).
- Fix: return `UNKNOWN_HERD` when herd absent/head≤0; for unweighed herds derive starting weight from species growth curve by age (`weightAtAgeKg`) and label result `estimated:true, basis:'default_curve'`. Symbols: `herd-work.ts#runWeighSession`.
- Regression (+): weigh sold herd's session → `UNKNOWN_HERD`, session still completable later? (or cancelled), no chore charged. (−): unweighed calves → stamp near curve weight, `estimated:true` echoed; adult weighed herd unchanged.

## HW-D — Medium — Drench product is a free, open-ended label
- Evidence: species gate only when rule matches (`engine/herd-work.ts:470-475`); unknown product → withdrawal 56 (`:508`); no inventory/lot debit anywhere in `runDrenchDecision`; rotation between invented labels resets targeted branch (`livestock-husbandry.ts:956-972`).
- Fix: closed product set from `TREATMENT_PRODUCT_RULES` anthelmintics (or catalog products), require inventory lot or charge product cost, reject unknown products. Symbols: `herd-work.ts#runDrenchDecision`, `livestock-husbandry.ts#TREATMENT_PRODUCT_RULES`.
- Regression (+): `product:'wormer'` with stock → efficacy/resistance as today, stock debited. (−): `product:'magic'` → `VALIDATION_ERROR/PRODUCT_SPECIES_MISMATCH`, session not completed, treatment not appended.

## HW-02 — Medium — Caller skill ignored but not echoed on success (still open)
- Evidence: `ignoredOperatorArgs` computed (`tools/registry/herd-work.ts:106-109`, lists only `'skill'`), echoed only in `OPERATOR_NOT_QUALIFIED` branch (`:121-124`); success returns spread engine data without it (`:145-221`).
- Fix: include `ignoredArgs:['skill'|'operatorSkill']` (whichever supplied) in every success/failure payload of `manage_herd_work`. Symbol: `tools/registry/herd-work.ts#herdWorkToolEntries invoke`.
- Regression (+): schedule with `skill:99` by owner → OK + `ignoredArgs:['skill']`. (−): unqualified hired operator + skill claim → `OPERATOR_NOT_QUALIFIED` + same echo (unchanged gate).

## HW-F — Low — Status hides rotation state; session cap is lifetime
- Evidence: status returns `drenchResistance` but not `lastDrenchProduct` (`herd-work.ts:228-235` tool; persisted engine `:525-528`); `MAX_HERD_SESSIONS=24` lifetime (`engine/herd-work.ts:48,271`).
- Fix: expose `lastDrenchProduct` in status; make session cap per-year or prune completed sessions. Symbols: `tools/registry/herd-work.ts status case`, `engine/herd-work.ts#MAX_HERD_SESSIONS`.
- Regression (+): after drench, status shows last product; year-2 bookings succeed after year-1 completions pruned. (−): 25th live session in one year still refused.

## HW-G — Low — Booking accepts past days; wrong-kind sessions report `WRONG_SPECIES`
- Evidence: day check 1–365 only (`herd-work.ts:278-284`); kind-mismatch codes `WRONG_SPECIES` at `:339,417,462`.
- Fix: reject `scheduledDay < clock.day` (current year) or interpret as next occurrence with explicit year; rename code `WRONG_SESSION_KIND`. Symbols: `scheduleHerdWorkDay`, `runWeighSession/runHoofTrimSession/runDrenchDecision`.
- Regression (+): booking yesterday → validation error naming next due date. (−): booking today/future unchanged.
