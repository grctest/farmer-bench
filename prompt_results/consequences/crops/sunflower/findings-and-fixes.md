# Findings and fixes — sunflower

## Resolved since prior audit

No prior `prompt_results/` for sunflower were found; nothing to reconcile.

## Findings

### U1 — Catalog water peak is `seed fill` but the Ky sensitive stage is `flowering` (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:203` (`sunflower: { overall: 0.85, flowering: 1.15 }`),
  `yield.ts:266` (only `flowering` maps to `flowering`), catalog
  `src/farmbench/catalog/data/crops/sunflower.json:70` (`water_sensitivity_peak: "seed fill"`).
- Why it matters: the catalog advertises seed fill as the drought-sensitive peak, but seed-fill
  drought falls back to the shallower 0.85 overall band while flowering receives the harsher 1.15.
  This under-prices the documented peak and over-prices flowering relative to the catalog.
- Fix: add a `seed fill` key to the sunflower Ky entry and map the machine `grain_fill` stage to it,
  or correct the catalog peak to `flowering` with provenance.
- Positive regression: withhold water at grain fill, assert Ky is 1.15 (not 0.85).
- Negative regression: withhold water at vegetative stage, assert Ky stays 0.85.
- Re-verified: `yield.ts:195-217` still has `sunflower: { overall: 0.85, flowering: 1.15 }` (`:203`), `waterStressStageFor` (`:249-291`) maps only `flowering` for sunflower, and `sunflower.json:70` still declares `water_sensitivity_peak: "seed fill"` (source-verified code; committed-artifact catalog).

### U2 — Pound lots flow through bushel-named settlement parameters (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/elevator.ts:916` (`quantityBu`, `priceCentsPerBu`),
  `elevator.ts:1034` (`settlementTicketForLot` passes lot quantity unchanged).
- Why it matters: for sunflower the quantity is pounds and the price is cents/lb. The product is
  correct, but the names and the `assertNonNegative(input.quantityBu)` contract invite a future
  lb→bu conversion that would misprice the lot by the 28–32 lb/bu test weight.
- Fix: rename to `quantityUnits`/`priceCentsPerUnit` or add an explicit unit discriminant.
- Positive regression: settle a 2,200 lb lot at 25¢/lb and assert net equals the pound product.
- Negative regression: assert no code multiplies by a test weight on this path.
- Re-verified: `elevator.ts:916-920` (`buildSettlementTicket`, `assertNonNegative(input.quantityBu)`) and `elevator.ts:1034-1073` (`settlementTicketForLot` passes `quantityBu` unchanged) (source-verified).

### U3 — Duplicate pollination entry points (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/bees.ts:616` (`pollinationSensitivityForEffect`, advisory) versus
  `bees.ts:655` (`pollinationSensitivity`, live).
- Why it matters: the advisory mapping is documented as not a second multiplier, but two exported
  sensitivity functions are easy to confuse.
- Fix: remove or clearly namespace the advisory function.
- Positive regression: live path uses `pollinationFactor` only.
- Negative regression: applying both sensitivities double-counts and fails a yield band test.
- Re-verified: `bees.ts:611-623` documents `pollinationSensitivityForEffect` as advisory; `bees.ts:655-657` is the live `pollinationSensitivity` used by `pollinationFactor` (`:690-709`) (source-verified).

---

## New findings (enhancement pass)

### NEW-01 (Critical) — Default zoned harvest bypasses sunflower settlement

- **Evidence class:** source-verified.
- **Symbols / locations:** `registry-work-order-harvest.ts:260-265`; `scheduler/index.ts:1055-1091`; `crop-zone-commit.ts:488-500`; `crop-zones.ts:1071-1142`; `crop-completion-harvest.ts:1058-1070` (whole-field Sclerotinia timing gate); `scenario.ts:724-745` + `run-config.ts:89-93`.
- **Why it matters:** the default path harvests zones through `harvestZone`, which receives only a reference price, day and year. It skips the Sclerotinia timing grade and disease value factor, bird/shatter exposure, field drydown moisture, DON/mycotoxin risk, the pollination and pest value factors, and nutrient export. It also stamps a synthetic `testWeight` of 54-60 lb/bu on a pound-denominated oilseed lot (`crop-zones.ts:1089-1092`, `:1139-1142`) - the exact unit confusion U2 warns about, only inverted. The lot grade is a moisture/test-weight guess at 13.5% moisture, so a damp, diseased sunflower lot can settle as if clean.
- **Fix:** route zoned harvest through the same settlement helper as the whole-field path (per-zone stand and settings, real moisture, Sclerotinia overlay, no synthetic test weight for non-bushel lots); keep the flower overlay as an injected branch.
- **Positive regression:** zoned vs whole-field harvest of the same head-rot-exposed sunflower stand → same grade, moisture, value factor and test weight (null for lb lots).
- **Negative regression:** a zoned flower harvest keeps its flower-only overlay; a clean, dry sunflower lot is not docked twice.
- **Canonical issue:** shared with `SBA-01`, `WW-C02`, `CAN-01`, `SUF-01`; fix in the shared helper.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| U1 | Confirmed |
| U2 | Confirmed |
| U3 | Confirmed |
| NEW-01 | New (Critical): zoned harvest bypasses sunflower settlement |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. No runtime probe: seed 1, standard ruleset, "standard diversified farm", 365-day horizon, not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
