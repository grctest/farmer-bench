# Stage 6 — Processor acceptance

**Question:** check `processorDeliveryAcceptance`; does a low score reject or
reprice a load?

## What the source shows

`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`:

- reasons: clinical sickness, quarantine, withdrawal, welfare below floor,
  under/overweight, past slot day, booked capacity;
- `accepted = reasons.length === 0`;
- `weightPenalty` up to 0.2;
- `welfarePremium = welfarePremiumMultiplier(welfareScore) - 1`;
- `priceMultiplier = 1 + welfarePremium - weightPenalty` (rounded to 3 dp);
- returns the carcass grade.

Callers (`send_to_processing` in `tools/registry/markets.ts`, processor queue in
`registry-livestock-depth.ts`) refuse the load when `accepted` is false and price
the payout with `priceMultiplier` when true.

## Verdict

**Works.** Low welfare rejects; mid/high welfare reprices. No gap.

## Evidence

Source-verified: `engine/livestock-processing.ts#processorDeliveryAcceptance`.
