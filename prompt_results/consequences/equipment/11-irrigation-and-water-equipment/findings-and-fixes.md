# Findings and fixes

Severity per shared contract. Every claim is **source-verified** unless marked.

## Resolved since prior audit

- **Prior F11-2 (servicePivot manufactures a pivot marker): PARTIALLY
  RESOLVED.** `servicePivot` now requires `hasIrrigationSystem` and refuses
  `NO_IRRIGATION_SYSTEM` (`water-operations.ts:633-664`). The second public
  writer named by the corrected prior scope, `inspect_pivot`, is still open
  (F2).
- **Prior NEW-01 (caller uniformity/growth-stage authority): PARTIALLY
  RESOLVED.** `resolveIrrigationAuthority` now prefers persisted field state
  and labels the source (`water-rights.ts:1630-1640`), but caller values are
  still accepted at booking and used as a fallback, while
  `WATER_CALLER_INPUT_HANDLING` declares `pivot_uniformity`/`growth_stage`
  `refused` (`:1482-1491`). F2.
- **Prior F11-1 (drought outlet advisory-only): STILL OPEN** as F1.
- **Prior F11-3 (Night burst bill without funds guard): STILL OPEN** as F3
  (once-key added at `agronomy-charges.ts#settleAgronomyCharges`, but the cash
  subtraction remains unconditional).
- **Prior F11-4 (repair_burst_pipe recomputes cost): STILL OPEN** as F4.
- **Prior F11-5 (well condition has no decay path): STILL OPEN** as F5.
- **Prior F11-6 (trough-check ring evicts same-day records): STILL OPEN** as F6
  (`water-operations.ts:607`).

## Critical

None.

## High

### F1 - Drought outlet decisions never reach settlement (prior F11-1)

- **Evidence:** source-verified.
- **Location:** `water-rights.ts#droughtOutletLotBlock` (`:403-455`),
  `#resolveDroughtOutlets` (`:530+`, explicitly advisory-only); returned as
  `droughtOutletAdvisory` in `tools/registry/markets-tool-sell-spot.ts:897-907`,
  `tools/registry/community.ts:1511,1596`, `tools/registry/water.ts:192`.
- **Why it matters:** a condemned (`severity >= 1`) or docked lot is sold at the
  independent `unitPrice`/`effectivePrice`, so drought damage is not refused or
  docked at any outlet.
- **Exact fix:** persist a per-lot drought grade ceiling at production and have
  the canonical settlement reader (`settledLotPriceCents`) apply the drought
  dock/refusal; do not dock every stored lot from farm-level severity.
- **Positive regression:** a drought-severity-1 lot is refused or zero-payable
  at sale, donation, feed diversion, insurance, salvage and collateral.
- **Negative regression:** a sound lot sells at the unchanged quote during an
  active farm-level drought.

## Medium

### F2 - Free caller pivot-uniformity writes remain (prior F11-2 remainder and NEW-01 remainder)

- **Evidence:** source-verified.
- **Location:** `inspect_pivot` writes any caller `uniformity_pct` (0-100) into
  `field.pivotUniformityPct` for free, with no pivot/right/well requirement and
  no alert (`tools/registry/field-work.ts:510-554`); `createIrrigateWorkOrder`
  accepts `uniformityPct`/`growthStage` onto the effect
  (`registry-work-orders.ts:2227-2266`); settlement falls back to them when the
  field value is absent (`water-rights.ts:1804-1816`) although
  `WATER_CALLER_INPUT_HANDLING` says `refused` (`:1489-1490`).
- **Why it matters:** an agent can set delivery efficiency to 100% for free
  instead of paying the 6,000c pivot service, or supply a peak stage. Persisted
  authority wins when present, but the gap-fill path and the free writer
  re-open it.
- **Exact fix:** gate `inspect_pivot` on `hasIrrigationSystem` and charge (or
  refuse to raise) uniformity; remove `uniformityPct`/`growthStage` from the
  irrigate effect or list them as `advisory` with an explicit echo.
- **Positive regression:** servicing a real pivot is the only paid way to raise
  uniformity; an order without keys settles identically.
- **Negative regression:** `inspect_pivot {uniformity_pct:100}` on a dryland or
  clogged field is refused or does not raise the factor; caller keys appear in
  `ignoredArgs`.

### F3 - Night burst repair posts without a funds guard (prior F11-3)

- **Evidence:** source-verified.
- **Location:** `agronomy-charges.ts#settleAgronomyCharges` posts the repair
  with `postOnceKeyedLedgerEntry`; `agronomy.ts:2157-2186` still does
  `finance.cashCents - totalChargeCents` unconditionally. The interactive
  `repair_burst_pipe` does guard cash (`tools/registry/infrastructure.ts:655`).
- **Why it matters:** two paths disagree on affordability; the Night path can
  drive cash negative without an obligation marker.
- **Exact fix:** share one affordability decision: either clamp the Night charge
  and record an uncovered obligation (`postUncoveredObligation` pattern), or
  document negative cash as intended and assert it in invariants.
- **Positive regression:** solvent farm is charged once and stamped.
- **Negative regression:** insolvent farm gets a recorded payable, not a silent
  negative cash jump.

## Low

### F4 - `repair_burst_pipe` recomputes the cost instead of reading the posted record (prior F11-4)

- **Location:** `tools/registry/infrastructure.ts:648-660` calls
  `burstPipeOutcome` rather than reading the stored `repairCostCents`/
  `burstCostPosted`.
- **Fix:** persist the repair cost on the field and return it.
- **Regressions:** positive - reported cost equals the ledger posting;
  negative - changing the constant cannot make the display differ from the charge.

### F5 - Well condition has no decay path (prior F11-5)

- **Location:** `water-rights.ts` `WellCapacityState.condition` defaults 100 and
  only `test_well` raises it (`tools/registry/water.ts`); `wellCapacityMm` reads
  it while pump/well infrastructure assets carry their own condition.
- **Fix:** let the infrastructure well/pump condition drive the capacity field,
  or remove the duplicate.
- **Regressions:** positive - a failed pump asset blocks irrigation; negative -
  a worn well cannot deliver full capacity.

### F6 - Stock-water check history is a shared ring (prior F11-6)

- **Location:** `water-operations.ts:607` appends and slices the last 24
  globally; alerts read the last 3. A frozen-trough alert for an early herd can
  be evicted.
- **Fix:** dedupe/cap per herd-day or keep unresolved frozen checks.
- **Regressions:** positive - one herd's check is unchanged; negative - a frozen
  trough stays alerted until heated.

## Enhancement summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | High | prior F11-1, still open |
| F2 | Medium | prior F11-2 remainder + NEW-01 remainder |
| F3 | Medium | prior F11-3, still open |
| F4 | Low | prior F11-4, still open |
| F5 | Low | prior F11-5, still open |
| F6 | Low | prior F11-6, still open |
