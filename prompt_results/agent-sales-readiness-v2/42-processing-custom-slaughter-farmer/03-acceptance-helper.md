# 03 Acceptance helper

## Scope

Does `processorDeliveryAcceptance` have any live caller, or is the advertised helper unwired?

## Answer

**It is wired.** `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:1006`) has two live callers, both on the public dispatcher surface:

| Caller | Tool | Call site |
|---|---|---|
| `send_to_processing` | carcass delivery / receivable | `src/farmbench/tools/registry/markets.ts:2233` |
| `process_livestock` | carcass processing into a saleable inventory lot | `src/farmbench/tools/livestock/registry-livestock-depth.ts:677` |

There is no "dead helper" finding for this symbol. Its sibling constants and helpers (`processorCapacityGate`, `processorCapacityForState`, `processorBookedHead`, `withProcessorSlotBooking`, `processorTransportSettlement`, `processorWeightBounds`) also have live callers.

Docs: `lat.md/livestock.md` (Dairy and processing → `livestock-processing.ts` prices slaughter), `lat.md/livestock-systems.md` (Welfare and husbandry), `lat.md/compliance-trade.md` (food-safety and withdrawal gates), `lat.md/marketing-channels.md`.

## What the helper enforces

From `livestock-processing.ts:1006-1075`, a delivery is accepted only when all of the following are true:

- `isClinicallySick(...)` is false;
- `quarantined !== true`;
- `withdrawalActive !== true`;
- `welfareScore >= DELIVERY_WELFARE_FLOOR` (`WELFARE_MINIMUM_STANDARD`);
- `avgWeightKg` is within `[minWeightKg, maxWeightKg]`;
- an explicit `slotDay` is not in the past;
- when `requestedHead`, `bookedHead` and `dailyCapacityHead` are supplied, `bookedHead + requestedHead <= dailyCapacityHead`.

It also returns `priceMultiplier` (welfare-to-price curve) and the state-derived `carcassGrade`, which the caller feeds into the payout.

## Probe evidence

`probes-current/probe-acceptance-weight.seed1.ts` / `.out` (staged broiler pen, disclosed: buy tool used, arrival marker cleared, `daysSinceBirth` 70):

- Heavy pen (5 kg) → `DELIVERY_REJECTED`, `reasons: ["overweight"]`, `welfareScore: 79`.
- The rejection keys are `[species, herdId, headCount, pickupDay, reasons, welfareScore, avgWeightKg]` — **no `enablingTool`**.

`probes-current/probe-dressing-welfare.seed1.ts` / `.out`:

- Healthy feedlot pen (600 kg, health 95) → `accepted: true`, `priceMultiplier: 1.041`.
- Welfare 79 pen → `accepted: true`, `priceMultiplier: 1.032`.

`probes-current/probe-send-slots-queue.seed1.ts` / `.out`:

- Same-day capacity overflow is caught *before* the acceptance helper by `processorDeliverySlots` → `NO_DELIVERY_SLOT`.

## What is broken or missing

1. **The capacity branch of `processorDeliveryAcceptance` is effectively shadowed.** In `send_to_processing` the slot plan is evaluated first (`markets.ts:2067`), so an over-capacity batch returns `NO_DELIVERY_SLOT` before `processorDeliveryAcceptance` is reached; the acceptance capacity branch only matters if the two counters disagree.
2. **`process_livestock` never passes `requestedHead` / `bookedHead` / `dailyCapacityHead`** to `processorDeliveryAcceptance` (`registry-livestock-depth.ts:677-687`), so the capacity leg is inert on that outlet.
3. **Weight refusals are hard to reach on the feedlot path.** `send_to_processing` exits with `NOT_READY` when `cullClassForHerd` puts weight below 70% of the feedlot market weight (`markets.ts:2048-2064`), so the acceptance helper's `underweight` branch is only reachable through the `process_livestock` outlet or through other species (broilers hit `IMMATURE_BATCH` first). The probe reached only `overweight`.
4. **No remediation hint** on `DELIVERY_REJECTED` (no `enablingTool`, no waypoint to `get_processor_queue` or the weight tool).

## Fix

- Include `enablingTool` in the `DELIVERY_REJECTED` payload in `markets.ts:2246-2262`: for `overweight`/`underweight` point to `manage_herd_work action:run_weigh_session` (weight is state-derived) or to `manage_livestock action:feed`, and for welfare reasons to `manage_livestock action:inspect`.
- Pass the slot ledger inputs in `registry-livestock-depth.ts:677` so the helper's capacity branch is reachable.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1).
- Outcome: **wired and live** — not dead code.

