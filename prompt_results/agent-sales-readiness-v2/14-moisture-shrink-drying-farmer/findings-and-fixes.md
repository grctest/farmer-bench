# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Preview moisture discount is not what settlement charges

- **Where:** `src/farmbench/engine/harvest.ts#moistureDiscountCents` (only
  caller `#moistureSettlementPreview`, consumed by
  `src/farmbench/engine/observe-views.ts` and `src/farmbench/tools/registry/logistics.ts`);
  `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` reports
  `discountCents` without deducting it ("settlement does not charge it").
- **Observed:** the agent sees a per-point moisture discount that is never
  charged. Actual settlement charges scale shrink
  (`elevatorScaleShrink`) plus a drying fee (`elevatorDryingFeeCents`), so the
  preview both omits the charged items and shows an uncharged one. A wet-grain
  decision made on the preview can be wrong by more than the whole discount.
- **Fix:** make `moistureSettlementPreview` price the actual settlement inputs
  (pass the lot, catalog handling profile and gate; call `elevatorScaleShrink`
  and `elevatorDryingFeeCents`), and either drop the per-point discount or label
  it explicitly `unchargedReferenceOnly`.

## F2 (Low) — Two drydown authorities with confusable names

- **Where:** `src/farmbench/engine/harvest.ts#drydownMoisture` (simple 0.5%/day)
  versus `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`
  (calibrated field model that actually stamps the lot).
- **Observed:** only the calibrated model settles; the simple helper feeds
  previews. An agent reading `moistureSettlementPreview.projectedMoisturePct`
  sees the simple model, not the settled estimate.
- **Fix:** have the preview call `estimateHarvestMoisture` for the field, or
  rename the simple helper to `flatRateDrydownMoisture`.

## F3 (Low) — No committed dry-versus-wet comparison

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** both routes settle cash, but no artifact shows which is better
  under a fixed seed or that the ticket reconciles.
- **Fix:** add a deterministic fixture that dries half a lot and sells the rest
  wet, asserting ticket lines equal posted cash.

## Non-findings (checked, no defect)

- `elevatorScaleShrink` and `elevatorDryingFeeCents` reach the ticket and net cash.
- `dryGrainLot` regrades through a helper with live callers and posts once-keyed costs.
- The ticket lines sum exactly to net; the posted amount is that net.
- Caller price/discount arguments are ignored on the sale path.
