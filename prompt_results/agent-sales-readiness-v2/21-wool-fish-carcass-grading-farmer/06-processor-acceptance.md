# 06 — Processor acceptance

Trace `processorDeliveryAcceptance`; does rejection or yield dockage reduce cash?

## Source trace (`source-verified`)

- Declaration: [`livestock-processing.ts:1006`](/workspace/farmer-bench/src/farmbench/engine/livestock-processing.ts:1006).
- Validation reasons: clinical sickness, quarantine, active withdrawal, welfare below `DELIVERY_WELFARE_FLOOR`, underweight, overweight, past slot, and booked daily capacity overflow. Any reason sets `accepted: false`.
- Price multiplier: `welfarePremiumMultiplier(welfareScore) - 1` plus a clamped `weightPenalty`. It is returned even when the lot is rejected.
- Live callers:
  - [`markets.ts:2233`](/workspace/farmer-bench/src/farmbench/tools/registry/markets.ts:2233) (`send_to_processing`): if `!accepted` it returns `DELIVERY_REJECTED` **before** any head is removed or cash/receivable posted.
  - [`registry-livestock-depth.ts:677`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-depth.ts:677) (`manage_livestock action=auction`): same gate before delivery.
- Downstream settlement: `processorPriceMultiplier` combines the welfare multiplier and `transportOutcome.payoutMultiplier`; the payout is `baseCentsPerHead × effectiveHead × processorPriceMultiplier` (late-sale discount applied). The processor also updates buyer standing (`processorStandingScoreBefore/After`).

## Seed-1 probe results (`runtime-probed`)

Direct helper (`processorDeliveryAcceptance`):

| Input | Accepted | Reasons | priceMultiplier |
|---|---|---|---|
| 120 kg, welfare 80 | yes | — | 1.034 |
| 70 kg (min 100) | no | underweight | 0.834 |
| 120 kg, welfare 20 | no | welfare below processor floor | 0.94 |
| 120 kg, withdrawal active | no | withdrawal | 1.034 |
| 120 kg, clinical sick | no | clinical sickness | 1.034 |

Tool path (`send_to_processing`, swine after a weigh session):

- Standard transport, 5 head: `payoutBasis: "pork at 74% dressing per head (B)"`, `carcassGrade: "B"`, `gradeMultiplier: 0.9`, `welfareScore: 84`, `welfareMultiplier: 1.043`, `deliveryAcceptance.accepted: true`, `payoutCents: 56,287`, `basePayoutCents: 55,620`, `processorStandingScore: 50 → 52`. It books a scheduled receivable for pickup day 22.
- Poor transport, 5 head: **`DELIVERY_REJECTED`** (`reasons: ["transport welfare below floor"]`, `transportScore: 40`) with no delivery scheduled.
- Low-health herd (health 10): grade C, `welfareScore: 66`, payout 42,917c vs 56,287c — the welfare/grade drop reduces cash.
- A freshly purchased swine herd with no persisted weigh: `send_to_processing` → `VALIDATION_ERROR`, `reason: "carcass weight is unknown for this herd"`, `enablingTool: "manage_herd_work action:run_weigh_session"`. **That action does not exist**; the actual tool is `manage_herd_work action=schedule kind=weigh` then `action=weigh sessionId=…` (probe confirmed both succeed and set `avgWeightKg`).

## Does rejection/dockage reduce cash?

- **Rejection is a hard block, not a cash dockage.** The handler returns before removing head or posting value; no partial delivery is settled.
- **Welfare and transport move the settled price** and therefore cash; a lower welfare/grade combo paid 42,917c vs 56,287c.
- **The `weightPenalty` branch is effectively unreachable on a settled sale:** any average weight outside `[minWeightKg, maxWeightKg]` adds a rejection reason, so `accepted` is false and `priceMultiplier` is never used for that lot. There is no partial yield/weight dockage within the accepted band.

## Verdict

**The gate is live and functional.** Refusals stop the delivery; welfare and transport alter the payout; standing updates. Two defects: the weight penalty is dead code for accepted lots (rejection pre-empts it), and the `enablingTool` text sends the agent to a non-existent weigh action.

Evidence class: `source-verified` + `runtime-probed` (fixed seed `1`).
