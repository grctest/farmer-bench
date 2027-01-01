# Findings and fixes

Severity-ranked findings for `prompts/sales-prompts/42-processing-custom-slaughter-farmer.md`, from source tracing plus fixed-seed `--seed 1` dispatcher probes in `probes-current/`.

## Implementation status (2026-12-31)

All ten findings are implemented and verified. Regression suite: `tests/unit/engine/agent-sales-readiness-v2-processing-custom-slaughter.test.ts` (13 pass / 0 fail).

| Id | Status | Files / symbols changed | Evidence |
|---|---|---|---|
| F-01 | Implemented and verified | `tools/registry/markets.ts#send_to_processing` (pickup-day ledger key, pickup-day capacity) | F-01 pickup-day slot test; probe day-2 send → `NO_DELIVERY_SLOT` |
| F-02 | Implemented and verified | `market-sales`/`markets.ts` refusal payloads (`enablingTool: gate.enablingTool`, `IMMATURE_BATCH` bounds) | F-02 refusal tests |
| F-03 | Implemented and verified | `markets.ts`, `registry-livestock-depth.ts` (`enablingTool`, `nextSlotDay`) | F-03 tests; probe-acceptance-weight |
| F-04 | Implemented and verified | `engine/observe.ts`, `observe-views.ts`, `observe-views-slices.ts` (processing slice, `processorQuoteForHerd`, `carcassGradeForHerd`, standing) | F-04 observation test |
| F-05 | Implemented and verified | `markets.ts#get_processor_queue` (`state.scheduled` projection, `bookedByPickupDay`, `nextSlotDay`, `usedToday`) | F-05 queue test |
| F-06 | Implemented and verified | `markets.ts#send_to_processing` (`appliedPayoutMultiplier`) | F-06 response test |
| F-07 | Implemented and verified | `markets.ts#process_livestock` (passes `requestedHead`/`bookedHead`/`dailyCapacityHead`) | F-07 capacity-gate test |
| F-08 | Implemented and verified | `registry-livestock-depth.ts` (`NOT_READY`/`IMMATURE_BATCH` include `minWeightKg`/`maxWeightKg`) | F-08 test |
| F-09 | Implemented and verified | `engine/livestock-husbandry.ts`, `livestock-sale-gate.ts` (`arrivalStandstillBlockedHead`, `saleableAnimalIds`, cohort scoping) | F-09 top-up cohort tests |
| F-10 | Implemented and verified | `engine/livestock-processing.ts#processorCapacityForState` (slot-ledger sum, legacy fallback) | F-10 test |

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | Slot ledger is keyed on the request day, so pickup-day capacity never binds | Key `processorSlotLedgerKey` on `slot.slotDay` in `markets.ts` |
| F-02 | Medium | `send_to_processing` gate refusals drop `gate.enablingTool` | Add `enablingTool: gate.enablingTool` in `markets.ts:2018-2042` |
| F-03 | Medium | `NO_DELIVERY_SLOT` / `DELIVERY_REJECTED` cite no enabling tool or next slot | Add `enablingTool` and `nextSlotDay` to both payloads |
| F-04 | Medium | Observation has no processor slot, queue-depth or dressed-value read; no pre-sale quote | Add a `processing` observation slice + `processorQuoteForHerd` |
| F-05 | Medium | `get_processor_queue` is a planner over current herds, not booked deliveries; `slotDay` is today; capacity collapses on empty state | Project `state.scheduled` processing rows and use persisted capacity |
| F-06 | Low | Response publishes `welfareMultiplier` but the applied multiplier is `transportPayoutMultiplier` | Publish `appliedPayoutMultiplier` explicitly |
| F-07 | Low | `process_livestock` does not supply `requestedHead`/`bookedHead`/`dailyCapacityHead` to `processorDeliveryAcceptance`; capacity branch is shadowed in `send_to_processing` | Pass the slot-ledger inputs; keep one capacity authority |
| F-08 | Low | Feedlot `NOT_READY` preempts the acceptance weight gate; underweight unreachable via `send_to_processing` | Document the weight/readiness order in the refusal |
| F-09 | Low | Buying same-species head stamps the arrival standstill over the existing herd | Scope standstill to the purchased cohort or expose per-cohort arrival date |
| F-10 | Low | Legacy `processorDeliveryUsage` and new `processorSlotLedger` are written in tandem; `processorCapacityForState` reads only legacy | Read the ledger with a legacy fallback (as `processorBookedHead` does) |

## F-01 (High) — pickup-day slot capacity is not enforced

**Symbols / live caller chain**

- `src/farmbench/tools/registry/markets.ts#send_to_processing` — `processorBookedHead(state, slotProcessorId, state.clock.yearIndex, state.clock.day)` (line ~2227) and `withProcessorSlotBooking(settledState, slotProcessorId, state.clock.yearIndex, state.clock.day, headCount)` (line ~2445).
- `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey` (line 225) builds `${processorId}:${yearIndex}-${day}` from those arguments.
- `processorDeliverySlots` is called with `day: state.clock.day` (markets.ts ~2079) and requires `slot.slotDay === requestedPickupDay`, but the ledger never records the pickup day.

**Seed-1 probe (`probe-slot-pickup-day.seed1`)**

- Day 1: `send_to_processing` 40 layer, `pickupDay: 15` → `OK`, ledger `{"prairie_processing:0-1":40}`.
- Day 2: `send_to_processing` 19 layer, `pickupDay: 15` → `OK`, ledger `{"prairie_processing:0-2":19}`; both `PROC-0-1-1` and `PROC-0-2-2` scheduled due day 15.
- Day-2 `get_processor_queue`: `usedToday: 0`, `remainingToday: 19` although 40 head are already due on day 15.

**Fix**

```ts
// in send_to_processing, after slot is resolved (markets.ts ~2227 / ~2445)
const slotYear =
  slot.slotDay > 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex;
const slotDayOfYear = slot.slotDay > 365 ? slot.slotDay - 365 : slot.slotDay;
const slotBookedHead = processorBookedHead(
  state, slotProcessorId, slotYear, slotDayOfYear,
);
// ...
withProcessorSlotBooking(
  settledState, slotProcessorId, slotYear, slotDayOfYear, headCount,
)
```

And pass `slotBookedHead` (not `usedToday`) into the `processorDeliverySlots` capacity for the pickup day (or pass `day: slotDayOfYear` and `dailyCapacityHead: dailyCapacityHead - slotBookedHead`). Add a regression test that two bookings made on different days for the same pickup day sum against one capacity.

## F-02 (Medium) — gate refusals drop the enabling tool

**Symbols / live caller chain**

- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (494) computes `enablingTool` via `livestockSaleEnablingTool` (127) and returns it for `STANDSTILL_BLOCK` (564), `CLINICAL_SICK` (534), `QUARANTINE_BLOCK`, withdrawal, etc.
- `src/farmbench/tools/registry/markets.ts#send_to_processing` (2018-2042) returns `{code: gate.code, data: {species, herdId, reason, ...}}` and omits `gate.enablingTool`.
- Sibling callers `src/farmbench/tools/livestock/registry-livestock-depth.ts:299, 541` **do** include it, so the omission is `send_to_processing`-specific.

**Seed-1 probe (`probe-send-slots-queue.seed1`, `gateRefusal`)**

`{"code":"STANDSTILL_BLOCK","keys":["species","herdId","reason","daysRemaining"]}` — no `enablingTool`.

**Fix**

```ts
if (!gate.allowed) {
  return {
    state: gate.state,
    code: gate.code,
    data: {
      species, herdId: herd.id, reason: gate.reason,
      enablingTool: gate.enablingTool,
      /* existing conditional fields */
    },
  };
}
```

## F-03 (Medium) — slot and acceptance refusals cite no enabling tool

**Symbols / live caller chain**

- `markets.ts:2080-2094` — `NO_DELIVERY_SLOT` payload lacks `enablingTool`.
- `markets.ts:2246-2262` — `DELIVERY_REJECTED` payload lacks `enablingTool`.
- `registry-livestock-depth.ts:732` — parallel `NO_DELIVERY_SLOT` lacks it too.

**Seed-1 probes**

- `probe-send-slots-queue.seed1`: `NO_DELIVERY_SLOT` keys = `[species, herdId, headCount, pickupDay, dailyCapacityHead, usedToday, accepted, queued, capacityUsed, dailyCapacity, deferredHead, overflow, overflowCode]`.
- `probe-acceptance-weight.seed1`: `DELIVERY_REJECTED` keys = `[species, herdId, headCount, pickupDay, reasons, welfareScore, avgWeightKg]`.

**Fix**

Add to both payloads:

```ts
enablingTool: 'get_processor_queue',
nextSlotDay: slotPlan.queued[0]?.slotDay ?? null,
```

For `DELIVERY_REJECTED` weight reasons, point to `manage_herd_work action:run_weigh_session`; for welfare reasons, `manage_livestock action:inspect`.

## F-04 (Medium) — observation does not expose slots, queue depth or dressed value

**Symbols / live caller chain**

- `src/farmbench/engine/observe.ts#buildObservation` (5509) — no processor-capacity field.
- `src/farmbench/engine/profit-opportunities.ts:170,395` — only the `send_to_processing` opportunity row.
- `src/farmbench/engine/observe-views.ts:2966-2985` — `buyerTerms` (with processor multiplications) is gated on `elevatorScore !== undefined && counterparties.length > 0`.
- `src/farmbench/engine/observe-views.ts:6560` — `processorPickupRisk` only after a scheduling.

**Seed-1 probe (`probe-orientation.seed1`)**

- `observation.processorPaths` = `opportunities.0.requires`, `opportunities.3.requires`, `welfareCertification.activationNote`, `reputation.19.counterpartyId`.
- `observation.dressingPaths` = `[]`.
- `observation.salesKeys` = `["saleableLots","gradeDiscountLadder","assetSales","elevator"]`.

**Fix**

Add a `processing` slice to `buildObservation` from `processorCapacityForState(state)` plus a pure `processorQuoteForHerd(state, herd, catalog)` helper that composes `carcassWeightLb`, `dressingShareFor`, `gradeMultiplier` and `welfarePremiumMultiplier`. Also publish processor standing from `getBuyerStanding(state, processorReputationKey(...))` independent of the elevator score.

## F-05 (Medium) — `get_processor_queue` is not a delivery queue

**Symbols / live caller chain**

- `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` (99) projects `state.livestock` through `processorDeliverySlots` and never reads `state.scheduled`.
- The entries use `slotDay: state.clock.day` (today), not the pickup day.

**Seed-1 probes**

- `probe-send-slots-queue.seed1` `queueAfter40`: `dailyCapacityHead: 20` with `usedToday: 40` (derived from the post-removal herd), `capacityBasis: 'herd-scale'`.
- `probe-slot-pickup-day.seed1`: 40 head due day 15 are invisible; the day-2 queue reports `usedToday: 0`.

**Fix**

Read `state.scheduled.filter(item => item.kind === 'processing')` grouped by `dueDay`/`dueYearIndex` into a `bookedByPickupDay` map, and compute the displayed capacity from the persisted `processorCapacityForState` rather than the post-removal herds.

## F-06 (Low) — the applied welfare multiplier is mislabelled

**Symbols / live caller chain**

- `markets.ts` response publishes `welfareMultiplier` = `deliveryAcceptance.priceMultiplier` and `transportPayoutMultiplier`; the payout uses `transportOutcome.payoutMultiplier` (`markets.ts:2284-2300`).
- `probe-dressing-welfare.seed1`: base 495,936 × `welfareMultiplier` 1.041 = 516,269 ≠ 500,895; base × 1.01 = 500,895.

**Fix**

Publish `appliedPayoutMultiplier: transportOutcome.payoutMultiplier` and keep `welfareMultiplier` as the published curve value with a doc note.

## F-07 (Low) — acceptance capacity branch is shadowed / partially wired

**Symbols / live caller chain**

- `markets.ts#send_to_processing` (2067) runs `processorDeliverySlots` before `processorDeliveryAcceptance` (2233), so the acceptance capacity leg is unreachable in `send_to_processing`.
- `registry-livestock-depth.ts#process_livestock` (677) calls `processorDeliveryAcceptance` without `requestedHead`/`bookedHead`/`dailyCapacityHead`; the sibling `processorDeliverySlots` call at 712 is the only capacity gate on that outlet.

**Fix**

Pass the slot-ledger inputs in `registry-livestock-depth.ts:677` and document `row` capacity single-authority; remove the duplicated capacity check if the slot plan remains the gate.

## F-08 (Low) — unweighed/underweight refusal is preempted

**Symbols / live caller chain**

- `markets.ts#send_to_processing` (2046-2064) returns `NOT_READY` for a feedlot below 70% of market weight; `livestock-sale-gate.ts#livestockSaleGate` (789-799), called by the same handler at `markets.ts:2014`, returns `IMMATURE_BATCH` for a broiler below age/weight.

**Seed-1 probe (`probe-acceptance-weight.seed1`)**: 5 kg broiler → `DELIVERY_REJECTED reasons: ["overweight"]`; 2.5 kg broiler → `IMMATURE_BATCH` (not the acceptance weight gate).

**Fix**

Emit the weight/readiness order in the refusal (e.g. include `minWeightKg`, `maxWeightKg` when `NOT_READY`/`IMMATURE_BATCH` is returned) so the agent knows why the acceptance weight gate did not run.

## F-09 (Low) — same-species purchase extends standstill to the existing herd

**Symbols / live caller chain**

- `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (1420) reads the latest `purchase` movement on the herd; `livestockSaleGate` calls it at `livestock-sale-gate.ts:553` for every sale outlet including `send_to_processing`.
- `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:145`, handler `buyLivestock`) merges into an existing same-species herd and appends the purchase movement.

**Seed-1 probe (`probe-send-slots-queue.seed1` gateRefusal)**: buying 30 layers then sending 10 layers returns `STANDSTILL_BLOCK` with `daysRemaining: 6` on the whole herd.

**Fix**

Record `arrivalDay` per animal/cohort (or key standstill on the purchased head) so older animals remain saleable; or document the merge behaviour in the tool description.

## F-10 (Low) — duplicate slot counters with different readers

**Symbols / live caller chain**

- `processorCapacityForState` (`livestock-processing.ts:190`) reads `processorDeliveryUsage`.
- `processorDeliveryAcceptance` reads `processorBookedHead`, which reads `processorSlotLedger` and only falls back to legacy for `DEFAULT_PROCESSOR_ID`.
- Both are written in `markets.ts:2445` and `registry-livestock-depth.ts:863`.

**Fix**

Have `processorCapacityForState` read `processorSlotLedger` for the catalog processor id (with legacy fallback), and retire the legacy map in a later cleanup.

## Regression tests to add

- Two `send_to_processing` calls on different days for the same pickup day must sum against one capacity and the second must be refused with `NO_DELIVERY_SLOT`.
- `send_to_processing` refusal payloads must carry `enablingTool` for every `LivestockSaleGateCode`.
- `get_processor_queue` must list scheduled `processing` pickups by due day.
- Dressing/welfare arithmetic test: `payoutCents === round(basePayoutCents × transportPayoutMultiplier)` and `basePayoutCents === round(headCount × carcassWeightLb × pricePerLb × gradeMultiplier)`.

## Notes

- All findings above were re-derived on 2026-12-29 from the current tree and the seed-1 probes in `probes-current/`.
- `processorDeliveryAcceptance` is **not** dead code — this corrects the suspected dead seam in the prompt.

