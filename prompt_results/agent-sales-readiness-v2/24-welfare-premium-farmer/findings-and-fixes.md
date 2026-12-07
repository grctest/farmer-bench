# Findings and fixes - 24 welfare premium

## F24-1 - Processor acceptance price multiplier is discarded at the markets outlet

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/livestock-processing.ts:1000-1016` (builds
  `priceMultiplier`), `src/farmbench/tools/registry/markets.ts:1636-1648` (only `accepted` and
  `reasons` used), `:1712-1727` (payout from transport welfare and standing). Consumed only at
  `src/farmbench/tools/livestock/registry-livestock-depth.ts:765`.
- **Why it matters:** the weight penalty (and the acceptance-level welfare term) never reaches
  cash at the main processor outlet. Welfare still prices through the transport multiplier, but
  an under/over-weight accepted animal is not docked as the acceptance function claims.
- **Fix:** apply `deliveryAcceptance.priceMultiplier` to `welfareAdjustedPayoutCents`, or delete
  the field and document that transport welfare is the only pricing authority.
- **Positive regression:** an over-weight accepted load pays less than an in-band load with the same welfare/head.
- **Negative regression:** an in-band load is not docked twice (multiplier applied exactly once).

## F24-2 - "Minimum standard" is not a hard gate on direct product sales

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/livestock-welfare.ts:79-83` (sub-50 discount) vs
  `src/farmbench/engine/livestock-processing.ts:973-974` and
  `src/farmbench/engine/livestock-health.ts:420` (hard gates).
- **Why it matters:** a herd at score 20 can still sell product directly at a 0.94x price; the
  minimum standard only refuses processor delivery and drives a cull reason. If the intent is a
  farm-wide minimum, the direct outlet leaks it.
- **Fix:** if intended, document the discount-not-refusal design; if not, refuse direct sale below
  `WELFARE_MINIMUM_STANDARD` with a specific code.
- **Positive regression:** a sub-50 herd is refused (or explicitly discounted) consistently across outlets.
- **Negative regression:** a herd at 50+ is not refused and pays the correct band multiplier.

## F24-3 - The 65/50 thresholds are not surfaced in observation

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/observe-alerts.ts:3077-3104` (score/band/multiplier/eligible only);
  constants at `livestock-welfare.ts:27` and `livestock-constants.ts:7`.
- **Why it matters:** the agent must reverse-engineer the thresholds from the multiplier to plan care spend.
- **Fix:** publish `premiumFloor: 65` and `minimumStandard: 50` alongside the welfare view.
- **Positive regression:** observation states the two thresholds and the current band they imply.
- **Negative regression:** a caller-supplied threshold override is ignored.
