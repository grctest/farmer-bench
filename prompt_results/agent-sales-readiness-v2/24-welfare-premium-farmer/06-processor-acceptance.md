# 06 — Processor acceptance: does a low score reject or reprice a load?

Stage question: check `processorDeliveryAcceptance`; does a low welfare score
reject or reprice a processor-bound load?

## Source trace

`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
(line 1006) takes `{ head, avgWeightKg, minWeightKg, maxWeightKg, welfareScore,
quarantined, withdrawalActive, clinicalSick, slotDay, day, carcassGrade,
requestedHead, bookedHead, dailyCapacityHead }` and returns
`{ accepted, priceMultiplier, reasons, nextSlotDay, grade }`.

- Rejection reasons include `'welfare below processor floor'` when
  `welfareScore < DELIVERY_WELFARE_FLOOR` (`WELFARE_MINIMUM_STANDARD = 50`),
  plus clinical sickness, quarantine, withdrawal, weight bounds, past slots and
  booked capacity.
- `priceMultiplier = 1 + (welfarePremiumMultiplier(welfareScore) - 1) -
  weightPenalty` (line 1056) — so the same function reprices as well as gates.
- Callers:
  - `src/farmbench/tools/registry/markets.ts:2233` (`send_to_processing`).
    - On `accepted === false` it returns `DELIVERY_REJECTED` before removing any
      head (the rejection happens before `removeHeadAndValue`).
    - After acceptance it runs `processorTransportSettlement`
      (`markets.ts:2280`), which re-checks the floor and applies the welfare
      multiplier once.
    - The `sent` payout is booked as a receivable (`scheduledId`, `pickupDay`)
      and the processor standing is adjusted (`processorStandingDelta: 2`).
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts:677`
    (`manage_livestock action=processor_delivery`, the hidden parallel path; see
    [05-minimum-standard.md](05-minimum-standard.md) M-2).

## Runtime evidence (`--seed 1`)

| arm | herd state | call | result |
|---|---|---|---|
| `PROCESSOR_HIGH` | score **87**, `welfareMultiplier 1.05` | `send_to_processing {herdId:"H-001", headCount:10}` | `OK`; `deliveryAcceptance {accepted:true, priceMultiplier:1.05}`; `payoutCents 1528` vs `basePayoutCents 1500`; `welfareScore 87`; `carcassGrade "B"`; `processorStanding 50 → 52`; head 60 → 50; `scheduledId PROC-0-1-1`, `pickupDay 15` (receivable, cash unchanged that tick) |
| `PROCESSOR_LOW` | score **43**, `meetsMinimumStandard false` | `send_to_processing {herdId:"H-001", headCount:10}` | `DELIVERY_REJECTED`; `reasons:["welfare below processor floor"]`; `welfareScore 43`; head 1400 → 1400; cash 10,000,000 → 10,000,000 |

## Verdict: pass

- A low score **rejects** the load with a clear, machine-readable reason before
  any head or value moves.
- A high score **reprices** the load upward (`priceMultiplier 1.05`, payout 1528
  vs 1500 base) and feeds the welfare multiplier into the actual payout.
- The accepted load changes real state: head removed, a payable/scheduled pickup
  created, processor standing moved (+2).

## Gaps / fixes

- **Finding M-2 (medium): duplicate, undiscovered outlet.** The
  `manage_livestock action=processor_delivery` branch
  (`registry-livestock-depth.ts:513`) implements the same gate and payout, but
  is not advertised in the `manage_livestock` description or
  `MANAGE_LIVESTOCK_ACTIONS` and is not documented in `lat.md`. Probe
  `PROCESSOR_DELIVERY` shows it works (43 → `DELIVERY_REJECTED` "herd below the
  canonical welfare minimum standard"; 87 → `OK`, `priceMultiplier 1.05`,
  `amountCents 4484`). Fix: publish it or delete it (see M-2).
- **Note: the `send_to_processing` response does not expose the
  processor arriving far enough ahead for the agent to see the receivable.**
  The accepted response carries `scheduledId` and `pickupDay`, and the cash
  delta in the same tick is zero (payment is due on the pickup day). The agent
  must call `get_finance`/`get_observation` to see the receivable. Not a defect,
  but worth a line in the tool description ("pays on pickupDay, not today").
- **Finding L-4 (low): the transport floor is a second, hidden rejection.** A
  herd at or above 50 can still be rejected after acceptance (`transport welfare
  below floor`) by `processorTransportSettlement` when the journey score drops
  below 50. This path is documented in `lat.md/livestock-systems.md` but the
  response merges it into the same `DELIVERY_REJECTED` code, so an agent cannot
  distinguish the herd gate from the journey gate without reading the reasons.
