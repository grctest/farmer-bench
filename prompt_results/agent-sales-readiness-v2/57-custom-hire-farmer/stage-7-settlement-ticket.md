# Stage 7 — Settlement ticket (`record_ancillary_income`)

Question: call `record_ancillary_income`; confirm the engine-derived quote is
authoritative and a caller-supplied price/units is rejected.

## What works (`runtime-probed`, seed 1)

- The tool exists and is reachable through the dispatcher
  (`src/farmbench/tools/registry/finance.ts:2928`, phase `M/A/E`, no hand-written
  `inputSchema` — args are the auto-collected fallback set including
  `offerId`, `workOrderId`, `rateCents`, `units`, `daysLate`, `completed`,
  `clientId`, cost legs, `offFarmHours`, `wageCentsPerHour`, `ownerHours`).
- **Caller price/units are never used.** With a published offer, the handler
  reads rate/units from the `custom_offer:` row and reports the caller's
  `rateCents`/`units` in `ignoredArgs`
  (`RECORD_WITH_EVIDENCE_AND_FAKE_PRICE`: passed 1 000 000 c / 1 000 units,
  settled `grossCents: 18000` from the 6000×3 offer, `ignoredArgs:
  ["rateCents","units"]`).
- **No offer, no settlement.** Unknown `offerId` → `NO_OFFER` with
  `ignoredArgs` (`RECORD_NO_OFFER_WITH_CALLER_PRICE`), cash unchanged.
- **No engine work evidence, no settlement.** A posted offer without a completed
  machine-bound harvest work order → `NO_WORK_EVIDENCE` with
  `enablingTool: 'harvest_field'` (`RECORD_WITHOUT_WORK_EVIDENCE`), cash
  unchanged. Evidence is read from persisted work-order truth
  (`completedHarvestWorkEvidence`, `finance.ts:202`): `operation === 'harvest'`,
  `status === 'complete'`, a real `machineId`/`lastMachineId`, and progress.
- **Licence gate.** `LICENCE_REQUIRED` when the offer says
  `licenceRequired: true` and no `custom_work_licence` row exists
  (`RECORD_LICENSED_OFFER_WITHOUT_LICENCE`).
- **Once-key on next-day replay.** Re-settling the same evidence on day 2
  returns `ALREADY_SETTLED` with
  `completionKey: custom_work_settled:WO-PROBE-HARVEST:combine_class7`
  (`RECORD_NEXT_DAY_REPLAY`), and the completion key is written into
  `programsState.funds`.
- **Owner-hour conflict.** `ownerHourConflict(ownerHours,
  OWNER_ANCILLARY_HOURS_AVAILABLE = 12)` rejects an over-budget request with
  `CAPACITY_EXCEEDED` (`RECORD_WAGE_OVER_OWNER_HOURS`: 20 h).
- **Wage path.** `offFarmHours`/`wageCentsPerHour` settles without an offer
  (`RECORD_WAGE_ONLY`) and is subject to the same phase cap.

## What is broken or missing for an agent

1. **Same-day multi-phase replay of one work order still pays.** The completion
   marker stores only the settlement *day* (`settlementMarker =
   absoluteRunDay + 1`, `finance.ts:3127-3130`), and `postingOnceKey` is set
   only when `priorCompletionMarker === 0` (`finance.ts:3145-3150`). Probe:
   the same `WO-PROBE-HARVEST:combine_class7` evidence paid `9000` in the
   afternoon, then paid `4500` again in the evening with **no once key**, and
   only the next-day call returned `ALREADY_SETTLED`
   (`RECORD_SAME_EVIDENCE_EVENING`, `RECORD_NEXT_DAY_REPLAY`). A single harvest
   order is therefore worth up to 19 500 cents across the day's three phases.
   F57-01 (high).
2. **Cost inputs are caller-supplied** (see Stage 3, F57-02).
3. **Tool inputs are schema-less.** `record_ancillary_income` and
   `post_custom_offer` have no `inputSchema`, so an unexpected key is not
   rejected by schema validation — it is simply ignored in the handler or falls
   into `ignoredArgs`. An agent learns nothing about the fields from the schema
   contract beyond the fallback key list.
4. **The per-phase write is not atomic with the ledger's once key on the
   same-day path.** Because `postingOnceKey` is `undefined` on same-day repeats,
   the `hasLedgerOnceKey` guard never runs for those retries.

## How to fix

- Key the completion guard on the evidence id alone
  (`isCustomWorkSettled(state, evidenceId)`) and refuse *any* repeat
  (`ALREADY_SETTLED`) regardless of day or phase; keep the phase ledger for
  multi-job days. Drop the day-based `settlementMarker`/`priorCompletionMarker`
  branch and always set `postingOnceKey = customWorkCompletionKey(evidenceId)`.
- Give `record_ancillary_income` and `post_custom_offer` explicit schemas so
  caller price/units are rejected with `VALIDATION_ERROR` (or visibly
  `ignoredArgs`) instead of silently accepted.
