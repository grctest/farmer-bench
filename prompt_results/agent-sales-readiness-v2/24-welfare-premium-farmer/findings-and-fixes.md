# Findings and fixes - 24 welfare premium

## F24-1 (Medium -> Low) - Processor acceptance price multiplier is discarded at the markets outlet

- **Severity:** Low (was Medium)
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
- **Re-verified:** `livestock-processing.ts:1015-1019` still returns the multiplier;
  `markets.ts:1712-1719` still settles on transport x standing; the acceptance value is only
  echoed at `markets.ts:1860-1866` (source-verified).
- **[INVALIDATED] "an under/over-weight accepted animal is not docked":** under/over-weight
  produces `underweight`/`overweight` reasons (`livestock-processing.ts:976-977`), so the load
  is refused at `markets.ts:1649-1662`; the weight penalty (`:1000-1011`) is unreachable when
  accepted.
- **Correction (Medium -> Low):** the welfare term is already paid once by
  `processorTransportSettlement` (`livestock-processing.ts:1136-1141`, called at
  `markets.ts:1692-1698`), so the original fix is a **Wrong target**: applying
  `deliveryAcceptance.priceMultiplier` would double-count welfare. The depth outlet's
  `acceptance.priceMultiplier / welfarePremiumMultiplier(welfare.score)` at
  `registry-livestock-depth.ts:764-766` is effectively a (vacuous) weight-penalty read, not an
  independent welfare payment.
  **Cross-report collision:** report 21's F21-2 proposes the identical fix; applying both would
  double-count welfare twice over. Resolve once, in the shared `processorDeliveryAcceptance`
  owner, per synthesis `02-cross-report-conflicts.md` §5.
  **Improved fix:** split the result into `welfarePremium` and `weightPenalty` (or return only
  `weightPenalty`), apply welfare at exactly one place, and add a contract test that the
  processor payout equals base x transport x standing once.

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
- **Re-verified:** `livestock-welfare.ts:79-83` still returns 0.9..1.0 below 50 and
  `registry-livestock-sales.ts:953-954` still multiplies it into revenue without refusing
  (source-verified).
- **Correction (semantics, severity unchanged):** `livestock-health.ts:420`/`:451` is
  `processorPickupOutcome` - a sub-50 score raises a missed-truck `WELFARE_REFUSAL` risk, not a
  "cull reason". The depth outlet also hard-refuses at `registry-livestock-depth.ts:582-594`
  (`DELIVERY_REJECTED`), so the hard gate applies at two delivery outlets, not one.

## F24-3 - The 65/50 thresholds are not surfaced in observation

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/observe-alerts.ts:3077-3104` (score/band/multiplier/eligible only);
  constants at `livestock-welfare.ts:27` and `livestock-constants.ts:7`.
- **Why it matters:** the agent must reverse-engineer the thresholds from the multiplier to plan care spend.
- **Fix:** publish `premiumFloor: 65` and `minimumStandard: 50` alongside the welfare view.
- **Positive regression:** observation states the two thresholds and the current band they imply.
- **Negative regression:** a caller-supplied threshold override is ignored.
- **Re-verified:** `observe-alerts.ts:3099-3105` still publishes only
  `score`/`band`/`premiumMultiplier`/`eligible`; the band names imply 85/65/50/30 but the
  premium floor and minimum standard are not stated as numbers (source-verified).

## New findings (enhancement pass)

## NEW-01 - Frozen processing-time welfare is overridden by any live herd of the same species

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:926-954`.
- **Why it matters:** the comment at `:926-928` says a processed meat lot's carried
  processing-time welfare score "is the authority so a low-welfare batch cannot regain the
  premium simply by being processed before sale". The code only uses that frozen score when
  `welfareHerds.length === 0`; if the agent keeps any live herd of the same species (e.g. a
  replacement broiler flock), `welfareScore` is recomputed from the live herd and the processed
  lot's snapshot is ignored. A low-welfare batch can therefore regain the premium, which is the
  exact outcome the comment says must not happen.
- **Fix:** for lots that carry `processingQuality`, price welfare from the lot snapshot
  (`Math.min` across the sold lots) first; consult live herds only for products without a
  lot-carried score (milk, eggs, wool).
- **Positive regression:** selling a low-welfare processed batch while an unrelated healthy
  herd is alive pays the batch's snapshot multiplier, not the live herd's.
- **Negative regression:** milk/egg/wool sales keep using current herd welfare, and a processed
  batch with no lot snapshot still falls back to live herds (or neutral).

## Enhancement pass summary

| ID | Disposition | Severity |
|---|---|---|
| F24-1 | Corrected (Medium -> Low; weight-penalty claim invalidated; fix wrong target, collides with 21/F21-2) | Low |
| F24-2 | Confirmed (semantic correction: pickup refusal, not cull reason; depth outlet also gates) | Low |
| F24-3 | Confirmed | Low |
| NEW-01 | New - processed-lot welfare snapshot overridden by live herd | Low |

Counts: 2 confirmed, 1 corrected, 0 invalidated, 1 new. No Critical/High finding.
