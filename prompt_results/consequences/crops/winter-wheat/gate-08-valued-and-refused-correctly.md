# Gate 8 — Valued and refused correctly

**Verdict: Partially functional** (source-verified).

One lot truth drives every outlet: `settledLotPriceCents` reads the persisted
grade, moisture, DON, sprout and germination, ignores caller price/grade keys
(`LOT_OUTLET_OVERRIDE_KEYS`), and feeds spot, forward/contract, elevator,
donation and feed against the same `GRADE_DISCOUNTS` table. The grain and straw
lots are separate products with no double count. The gap is the whole-field
winter-wheat DON signal: `donRiskPct` is never stamped there (F3), so the
`sample` grade cap that a DON-suspect wheat lot should carry is absent on that
path (the zoned path stamps it).

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `sell_product`, `settle_elevator`, `deliver_to_coop`, `donate`, `haul_load`; read side `get_inventory`, `get_elevator_matrix`. |
| Registration / availability predicate | Standard phase predicates; grain lots route to crop-sale outlets (`cropSaleRedirectFor` redirects `sell_product` to `sell_spot`/`settle_elevator`); elevator requires a same-day `schedule_delivery` booking and a `haul_load`. |
| Handler | Market/settlement handlers (`markets.ts`, `logistics.ts`, `storage.ts`); `buildSettlementTicket` (`elevator.ts`); `commitDonation` (`community.ts`). |
| Engine mutation | Sale/disposal consumes or retires the lot, posts one ledger settlement; no hidden state. |
| Scheduler / Night caller | `createMarketSystem` ages grades and re-stamps co-stored risk; sale happens in the market tick. |
| Persisted state | Lot `productId`, `grade`, `moisturePct`, `donRiskPct`, `sproutDamagePct`, `testWeight`, `valueCents`, `storageStructureId`; `state.ledger.postings`; `state.finance.cashCents`. |
| Observation / alert | `get_inventory` publishes lot quality; `cropQualitySaleOverlay` is advisory-only; no caller price affects settlement. |
| Recovery action | Drying/aeration before sale changes the lot truth; disposal/donation retires a refused lot. |
| Buyer / disposal gate | `settledLotPriceCents` → `cropQualityRefusal` → `buildSettlementTicket`; `LOT_OUTLET_OVERRIDE_KEYS` echoed in `ignoredArgs`; `GRADE_DISCOUNTS` covers `sample` 0.15, `sprout_damaged` 0.25, `US No. 3` 0.05, `US No. 2` 0.02, `US No. 1` 0; `donRiskPct >= 50` caps any crop to `sample`. |
| Ledger / NAV settlement | Cash received from the settled ticket; inventory removed; `computeNav` reads cash and remaining inventory. |
| Exact source symbols | `engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS`; `engine/grade-discounts.ts#GRADE_DISCOUNTS`, `#gradeDiscountResolution`; `engine/elevator.ts#buildSettlementTicket`; `engine/crop-quality.ts#cropQualityRefusal`, `#donAdjustedMycotoxinRisk`, `#settlementGradeCapForLot`, `#MALTING_DON_REJECT_RISK_PCT`; `engine/food-safety.ts#LOT_OUTLET_OVERRIDE_KEYS`; `engine/drying.ts#effectiveGradeForLot`; `engine/crop-completion-harvest.ts#applyHarvestCompletion` (whole-field lot grade + `donRiskPct` guard); `engine/crop-zone-commit.ts#applyZoneDECommit` (zoned lot grade + `donRiskPct`). |
| Evidence class | source-verified. |

## Same-truth checks (source-verified)

- **Caller price / grade overrides**: rejected and echoed in `ignoredArgs`
  (`LOT_OUTLET_OVERRIDE_KEYS`); `settledLotPriceCents` evaluates the persisted
  lot truth before building the ticket.
- **DON**: `donRiskPct >= MALTING_DON_REJECT_RISK_PCT` (50) resolves the grade
  to `sample` in `settledLotPriceCents` for any crop. The zoned path stamps
  `donRiskPct = round(diseasePressure * 100)` on a wheat lot; the whole-field
  path does not (F3), so the whole-field lot can price without the DON cap.
- **Sprout**: `sproutDamagePctForHarvest` is derived from realized moisture,
  delay and rain; the grade steps to `US No. 3` / `sprout_damaged` and
  `GRADE_DISCOUNTS.sprout_damaged = 0.25` reaches every outlet.
- **Wheat hard refusal**: `cropQualityRefusal` has no `winter_wheat` branch, so
  a sprout/DON wheat lot is discounted/ceilinged to `sample` rather than
  zero-payable refused. That is a documented design choice, not a bypass, but
  it differs from barley's zero-payable DON refusal.
- **Straw**: a `straw-bedding` lot is a distinct product from the grain lot and
  cannot carry a grain price or be minted without `recoveredStrawKg > 0`.

## Bypass attempts

| Attempt | Result |
|---|---|
| Relabel grade / pass price at sale | `LOT_OUTLET_OVERRIDE_KEYS` rejects; persisted grade unchanged. |
| Donate a held/unsound lot | `commitDonation` refuses held/untraceable/unsound lots; sound unsellable donation books no cash and neutralises standing. |
| Lot split | Lots have unique deterministic ids (`L-<order.id>` / `L-<order.id>-STRAW`); a split cannot reuse a retired lot id. |
| Collateral / insurance / second sale | Lot is consumed or retired on sale; a second sale cannot find the removed lot. |
| Phantom straw lot from a failed stand | No harvest completion → no `postHarvestLedger` → no straw lot. |

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizon; evidence class source-verified._
