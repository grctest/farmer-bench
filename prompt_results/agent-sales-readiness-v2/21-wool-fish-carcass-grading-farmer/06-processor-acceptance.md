# Stage 6 — Processor acceptance

**Question:** trace `processorDeliveryAcceptance`; does rejection or yield
dockage reduce cash?

## What the source shows

- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
  refuses for clinical sickness, quarantine, withdrawal, welfare below
  `DELIVERY_WELFARE_FLOOR` (= `WELFARE_MINIMUM_STANDARD` 50), under/over weight,
  a past slot day or booked capacity. It returns `accepted`, the reasons, a
  `priceMultiplier` (canonical welfare premium minus a weight penalty) and the
  carcass grade.
- Callers: `tools/livestock/registry-livestock-depth.ts` (processor queue) and
  `tools/registry/markets.ts` (`send_to_processing`). A refusal is returned before
  `removeHeadAndValue` posts any head or value removal (lat.md: "refuses an
  over-capacity load before removeHeadAndValue posts any head or value removal").
- The accepted `priceMultiplier` scales the per-head payout.

## Verdict

**Works.** Rejection blocks the sale (no cash change) and acceptance reprices by welfare/weight.

## Evidence

Source-verified: `engine/livestock-processing.ts#processorDeliveryAcceptance`,
`tools/registry/markets.ts`, `tools/livestock/registry-livestock-depth.ts`.
