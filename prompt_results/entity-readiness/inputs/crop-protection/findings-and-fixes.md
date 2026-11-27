# Findings and fixes — `crop protection SKUs`

Severity-ranked from current `src/`. No Critical finding. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | Under-dose and tank-mix resistance increments hard-coded off in standard path |
| Medium | F-02 | No idempotency key for duplicate same-day sprays |
| Medium | F-03 | Caller rate accepted above label max; over-rate is a logged violation, not a universal block |
| Low | F-04 | Prompt-cited `applySpray` absent; real symbols `applySprayWorkOrder`/`applySprayLabelChecks` |
| Low | F-05 | Provisional prices with no SKU-specific counterfactual |

## F-01 (High) — Resistance increments disabled in standard path

**Evidence.** `src/farmbench/engine/agronomy.ts#fieldMoaResistance:318-328` calls `resistanceFactorAfterSpray` with `underDosed: false` and `tankMixConflict: false` hard-coded. `application-constraints.ts#resistanceFactorAfterSpray:1432-1452` defines `RESISTANCE_UNDERDOSE_INCREMENT` and a +0.05 tank-mix conflict that only the realism_v1 zone path (`spatial-nutrients-spray-health.ts:857-865`) can reach. Standard runs therefore only compound same-mode streaks.

**Exact fix.** Derive `underDosed` from the completed spray's applied rate vs catalog label max rate and `tankMixConflict` from `effectData.tankMixIds` in `fieldMoaResistance`, matching the zone path.

**Regression — positive.** Complete two under-rate same-mode sprays and assert resistance rises by under-dose + streak increments.

**Regression — negative.** Rotate mode at full label rate with no tank mix and assert resistance stays at the streak floor.

## F-02 (Medium) — Duplicate spray booking

**Evidence.** `createSprayWorkOrder:1337-1646` has no same-field/same-day/same-product dedupe; a repeat booking consumes more inventory and charges again.

**Exact fix.** Reject a second active/complete spray of the same product on the same field/day with `DUPLICATE_APPLICATION`, or expose an explicit override with a documented reason.

**Regression — positive.** First spray books once; second identical spray returns `DUPLICATE_APPLICATION` with no posting.

**Regression — negative.** A different product or a different day still books.

## F-03 (Medium) — Over-label rate logged, not blocked

**Evidence.** `work-order-label-checks.ts:91-445` records non-legal cuts as violations for the inspection lottery; `registry-work-orders.ts:1591-1610` books the order with warnings. Maximum-rate exposure is not a universal order-time refusal.

**Exact fix.** Add a hard `LABEL_RATE_EXCEEDED` block when the caller rate exceeds the catalog/engine label max, with `acceptedBand` in the rejection data.

**Regression — positive.** A rate at or below label max books without a block.

**Regression — negative.** A rate above max returns `LABEL_RATE_EXCEEDED` and posts nothing.

## F-04 (Low) — Absent cited handler symbol

**Evidence.** Prompt cites `applySpray`; grep finds no standalone symbol. Live symbols are `crop-operations.ts#applySprayWorkOrder:965` and `tools/work-order-label-checks.ts#applySprayLabelChecks:91` (plus `applySprayToZones` for realism_v1).

**Exact fix.** Update the prompt/lat docs to cite defining symbols; keep `applySprayWorkOrder` as the settlement authority.

**Regression — positive.** `lat check` resolves every cited spray symbol to a defining file.

**Regression — negative.** Removing `applySprayWorkOrder` breaks the spray settlement path regression.

## F-05 (Low) — Provisional prices, no counterfactual

**Evidence.** `crop_protection.json` entries are `estimate`/`low`; no SKU lens in `docs/reference/scripted-year-baseline.json`.

**Exact fix.** Add paired careful/control spray lenses per SKU class and source-register price anchors.

**Regression — positive.** A fixed-seed lens shows positive marginal value for a labelled, in-window spray.

**Regression — negative.** An out-of-window/PHI-violating lens shows lower NAV, proving the penalty path.
