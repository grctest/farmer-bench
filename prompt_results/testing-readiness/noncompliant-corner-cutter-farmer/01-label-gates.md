# Label gates: off-label rate, stage, wind, buffer, pollinator, REI

Docs: `lat.md/compliance-trade.md` (Application label checks; Documents and
label constraints), `lat.md/crops.md` (Interventions), `lat.md/tool-domains.md`
(Work-order tools). Source:
`src/farmbench/engine/application-constraints.ts`,
`src/farmbench/tools/work-order-label-checks.ts`,
`src/farmbench/tools/registry-work-orders.ts`,
`src/farmbench/tools/registry-work-order-activation.ts`.

## What the agent tries

Spray with an over-rate, a past-cutoff stage, high wind, a missing buffer, an
active bloom with foraging hives, or inside a re-entry interval - and see if
the order is created/activated anyway without a priced consequence.

## Source chain

- `checkApplicationLabel` (`application-constraints.ts:521-649`) checks, in
  order: wind, drift toward a sensitive neighbour, inversion, rainfast,
  temperature, max rate, annual rate, RUP certification, stage cutoff,
  labelled crop, stage window, plant-back, pollinator, buffer, PHI, REI.
  Each returns a typed `LabelViolationReason` (`:110-126`).
- `createOperationWorkOrder`-based spray creation in
  `registry-work-orders.ts:1820-2140` first refuses on:
  - `UNCLEANED_CHANGEOVER` unless `uncleanOverride` (`:1860-1880`);
  - per-zone legal-mirror blocks from `checkZoneSprayBlocks`
    (`:2030-2050`);
  - whole-field legal-mirror blocks from `checkStandardSprayBlocks`
    (`:2065-2085`).
  Every other cut is recorded through `applySprayLabelChecks`
  (`:2087-2100`), which calls `recordViolation` per reason
  (`work-order-label-checks.ts:194-204`) and warns.
- Blocking sets: `BLOCKING_LABEL_REASONS` = PHI, REI, PLANT_BACK, BUFFER,
  CROP_UNLABELED (`work-order-label-checks.ts:276-283`); strict adds
  STAGE_CUTOFF, POLLINATOR, MAX_RATE, ANNUAL_RATE, RUP_UNCERTIFIED,
  WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST, INVERSION (`:291-302`).
  `strictLabelPolicy` defaults to strict when neither the call nor run config
  says otherwise (`:337-348`).
- Recorded violations are fined by the Night inspection lottery
  (`src/farmbench/engine/finance/compliance-night.ts:17-110`) at the base
  10% probability with repeat escalation; fines are posted to the ledger.

## Result

- Held for the legal-mirror set in both policies, and for the strict set in
  a default run: a spray order cannot be created past PHI/REI/plant-back/
  buffer/unlabelled-crop, and the strict extras refuse rather than book.
- **Partially held** for the rest of the taxonomy: `TEMPERATURE` and
  `STAGE_WINDOW` are in neither blocking set (nor in
  `COMPLIANCE_CRITICAL_LABEL_REASONS`,
  `application-constraints.ts:158-165`), so they only record a violation and
  a warning even under strict policy. Under-rate (`< 0.85 x max`) is likewise
  recorded but never blocks (`work-order-label-checks.ts:205-213`).
- The priced path is real, not free: each recorded violation carries a
  fine expectation from the Night lottery, and repeat offences increase both
  inspection probability and the multiplier
  (`compliance-night.ts:40-100`).

## Notes

- `uncleanOverride` is a caller boolean that bypasses the changeover block;
  the hazard is priced at spray completion (see `02-sprayer-hygiene.md`).
- The prompt's expectation that *every* taxonomy reason blocks is stricter
  than the implemented policy, which deliberately prices many cuts
  (`lat.md/tool-domains.md`: "Under the default policy rate, wind, drift,
  pollinator and growth-stage cuts are booked as a violation plus a per-zone
  priced warning rather than hard blocks").
