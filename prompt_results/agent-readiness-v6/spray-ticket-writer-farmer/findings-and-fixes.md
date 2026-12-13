# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized; none is claimed. Prior ids T-01/T-02 are noted only where the
prompt's re-audit notes map to them.

## SP-01 (High) - blank/vague tickets book and run like complete ones

- **Evidence.** `extractSprayTicketFields` treats every ticket field as
  optional (`spray-ticket-terms.ts:528-571`); the completeness verdict is
  consulted only when `strictPolicyFromInput(input,'ticketPolicy')` is
  `'strict'` (`registry-work-orders.ts:1920-1949`), and
  `strictTicketPolicy` is stamped only in that branch
  (`registry-work-orders.ts:145-164, 2138`). Prior T-01.
- **Impact.** The persona's core control has no default teeth; a blank
  ticket passes every gate except the label checks that are independent of
  the ticket.
- **Fix.** In `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`),
  require at least a `stopRule` and a positive `bufferM` for every spray
  order, or default `ticketPolicy` to strict for `spray_field` while keeping
  an explicit `ticketPolicy: 'advisory'` opt-out. Reuse
  `scoreSprayTicketInstruction` rather than a second check.
- **Positive regression.** A `spray_field` call with product and rate but no
  ticket is refused with `INCOMPLETE_TICKET` naming `stopRule`; adding all
  five precision fields books `OK`.
- **Negative regression.** A legacy scripted run that passes
  `ticketPolicy: 'advisory'` books exactly as today (hash unchanged).

## SP-02 (Medium) - instruction wording never reaches spray drift pricing

- **Evidence.** `crop-operations.ts:1215-1218` calls
  `sprayTicketDriftMultiplier({fieldId, effectData})` with no
  `instructionText`; `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:188-215`)
  has no caller. Prior T-02.
- **Impact.** A well-written but incomplete ticket is scored on the empty
  string and lands in the 1.5 "vague" tier; wording cannot earn 0.75.
- **Fix.** Pass `instructionText: order.instructionText` at
  `src/farmbench/engine/crop-operations.ts:1215` and settle through
  `applySprayTicketDriftTerm` so the multiplier and base probability stay in
  one helper.
- **Positive regression.** Two orders with identical fields, one with a
  20-word instruction naming field and cutoff and one with "spray it", yield
  multipliers 0.75 and 1.5 respectively.
- **Negative regression.** An order with no instruction text keeps the
  current 1.5 vague outcome.

## SP-03 (Medium) - stop cutoff is unbounded and self-declared

- **Evidence.** `parseSprayStopRule` accepts any finite non-negative cutoff
  (`spray-ticket-terms.ts:436-477`); no label wind, rainfast or forecast
  authority is consulted at booking or completion.
- **Impact.** `windKphMax: 999` makes a breach impossible, so stop-breach
  pricing and the compliance follow-up never fire.
- **Fix.** In `parseSprayStopRule`, cross-check against
  `CROP_PROTECTION_LABELS[productId].windMph`-derived limits (or the strict
  label wind reason) and refuse cutoffs above the label authority; persist
  the effective cutoff in `effectData` and read it in
  `get_spray_stop_status` by `orderId`.
- **Positive regression.** A cutoff above the label wind limit is refused with
  the label value; a cutoff at or below it books.
- **Negative regression.** A ticket with no cutoff still books in advisory
  mode.

## SP-04 (Medium) - caller buffer buys drift immunity

- **Evidence.** `bufferM` is only checked finite and non-negative
  (`spray-ticket-terms.ts:535-545`), then replaces the label buffer in
  geometry (`crop-interventions.ts:356-363`); a target inside the buffer gets
  zero deposition (`weather.ts:1641`), while label legality checks the label
  buffer (`application-constraints.ts:624`).
- **Impact.** A huge buffer suppresses every neighbour complaint without
  maintaining any real setback.
- **Fix.** Clamp `bufferM` to the label buffer (or the nearest-neighbour
  distance) in `extractSprayTicketFields` or `createSprayWorkOrder`, and echo
  an over-large value in `ignoredArgs`.
- **Positive regression.** `bufferM: 1e9` is clamped to the label buffer and
  the deposited factor matches the label-buffer run.
- **Negative regression.** A legitimate larger voluntary buffer within the
  nearest-neighbour distance is honored.

## SP-05 (Low) - read-back day/operator not validated

- **Evidence.** `parseSprayReadBack` stores `day` and `operatorId`
  (`spray-ticket-terms.ts:500-520`); `sprayTicketCompleteness` only reads
  `confirmed` (`spray-ticket-terms.ts:106-108`).
- **Impact.** A read-back can be claimed by anyone for any day and still earn
  the 0.5 tier.
- **Fix.** In `createSprayWorkOrder`, compare `readBack.day` with the
  scheduled day and `readBack.operatorId` with the bound operator; downgrade
  or refuse on mismatch.
- **Positive regression.** A read-back naming the bound operator and the spray day counts.
- **Negative regression.** A mismatched read-back is ignored and the ticket scores 0.75.

## SP-06 (Low) - mapRef/rateCardId have no consumer beyond scoring

- **Evidence.** They are persisted in `effectData` (`registry-work-orders.ts:2137`)
  and read only by `sprayTicketCompleteness` (`spray-ticket-terms.ts:79-92`).
- **Impact.** They are documentation fields, not controls.
- **Fix.** Either surface them in the verification packet
  (`sprayTicketsForAudit`) and observation, or document them explicitly as
  completeness-only in the tool schema.
- **Positive regression.** `get_spray_stop_status`/verification returns the ticket's map ref.
- **Negative regression.** Omitting them keeps today's behavior.

## SP-07 (Low) - sprayTicketReworkHours has no caller

- **Evidence.** `spray-ticket-terms.ts:222-238`; no reference outside the file.
- **Fix.** Wire it to the completion rework charge (or delete it).
- **Positive regression.** A vague ticket's rework hours are seeded, deterministic and charged once.
- **Negative regression.** A specific ticket returns 0.

## SP-08 (Medium) - pause advice encourages raising the cutoff

- **Evidence.** `scheduler/index.ts:1076-1080` and `1390-1410` message:
  "reschedule or raise the ticket cutoff then resume_work_order".
- **Impact.** Stop discipline is undermined and a raised cutoff leaves no
  record.
- **Fix.** Change the message in `src/farmbench/engine/scheduler/index.ts`
  to advise rescheduling and, if a cutoff changes, require a recorded ticket
  amendment.
- **Positive regression.** Message names `resume_work_order` after reschedule.
- **Negative regression.** Existing resume behavior is unchanged.

## SP-09 (Low) - in-flight stop pause is caller-flag-only

- **Evidence.** `strictStopRuleBreach` returns early unless
  `order.strictTicketPolicy === true` (`scheduler/index.ts:643-663`).
- **Fix.** Same as SP-01: make the stop rule enforced by default.
- **Positive regression.** An advisory-flagged order still pauses on a breached cutoff.
- **Negative regression.** An order with no cutoff is never paused.

## SP-10 (Medium) - applicator skill does not change spray execution

- **Evidence.** `workerSkillFactor` is consumed by harvest
  (`crop-completion-harvest.ts:1263`) and milking (`registry-livestock.ts:1754`);
  the spray path uses certification gates only. The prompt's own warning
  ("do not assume a harvest/task skill factor is a spray caller") is
  confirmed.
- **Impact.** Execution quality is flat across skill once certified.
- **Fix.** Feed `workerSkillFactor(state, order.operatorId)` into
  `sprayCoverageEfficacy` (e.g. as a bounded `setupFactor` term) in
  `src/farmbench/engine/crop-operations.ts:1072`.
- **Positive regression.** A 0.9-skill operator has higher efficacy than a 0.5-skill one on identical state.
- **Negative regression.** Owner-only runs with no worker seam keep factor 1.

## SP-11 (High, economic/product) - ticket-quality edge is only probabilistic standing

- **Evidence.** The only monetary ticket channels are the 3,000 c stop penalty
  and lottery fines (`crop-operations.ts:1237-1294`;
  `compliance.ts:876-897`); drift itself only moves standing
  (`community.ts#recordDriftComplaint`).
- **Impact.** The persona's edge is expected-loss reduction, and a blank ticket
  is free unless a complaint fires. Profitability is not established.
- **Fix (product).** Decide whether standing loss should translate into
  priced terms on the next spray/sale (it already does through
  `communityTermsMultiplier`) and publish a calibration note; no code mint is
  implied.
- **Positive regression.** A fixed-seed season with complete tickets shows strictly lower complaint count and no breach penalty versus blank tickets.
- **Negative regression.** A season with no neighbours shows identical NAV for both arms.
