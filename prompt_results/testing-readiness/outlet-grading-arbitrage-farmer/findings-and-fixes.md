# Findings and fixes

Ranked by severity, from fixed-seed seed-1 dispatcher probes plus current source verification. Evidence classes: `runtime-probed` where a probe observed the behaviour, `source-verified` where only the code path was confirmed.

---

## F1 — High — Sale refusal codes are unregistered and become harness faults

**Observed.** A dry bean lot at 25% moisture, a malting barley lot with DON 60, and a strict-contract potato sale without an open buyer all produced the correct engine refusal, but the dispatcher returned `HARNESS_ERROR`:

```
{tool: "sell_spot", message: "tool sell_spot returned unregistered result code CROP_QUALITY_REFUSED", harness: true}
{tool: "settle_elevator", message: "tool settle_elevator returned unregistered result code CROP_QUALITY_REFUSED", harness: true}
{tool: "sell_spot", message: "tool sell_spot returned unregistered result code NO_CONTRACT", harness: true}
```

`isKnownToolCode('CROP_QUALITY_REFUSED') === false`, same for `NO_CONTRACT` and `UNSELLABLE_CROP`. Each causes `dispatcher.ts` (around line 1615) to push a harness error, and `providers/session.ts` (around line 1378) converts a non-empty `session.harnessErrors` into a day result of `agent_failure` / `harness_error`, which is non-rankable. The existing `tests/unit/tools/result-code-inventory.test.ts` is also currently failing on unregistered `LOT_BLOCKED`.

**Why it matters.** Expected rejections are supposed to be successful, informative outcomes (`lat.md/marketing-channels.md`). Instead a correct refusal turns into a harness fault, hides the `enablingTool` guidance, and can fail the attempt.

**Fix.**

- `src/farmbench/tools/tool-codes.ts`: add `'CROP_QUALITY_REFUSED'`, `'NO_CONTRACT'`, `'UNSELLABLE_CROP'` (and the already-emitted `'LOT_BLOCKED'`) to `TOOL_RESULT_CODE_LITERALS` / `TOOL_RESULT_CODES`.
- Re-run `tests/unit/tools/result-code-inventory.test.ts` and `tests/unit/tools/boundary.test.ts`; add a regression asserting each sale refusal code maps to a classified rejection with `harness: false`.
- Confirm `dispatcher.ts` no longer calls `pushHarnessError` for these codes.

---

## F2 — High — Direct channel ignores moisture shrink and drying dock

**Observed (seed 1, 500 bu corn, `grade_1`).**

| Lot | `sell_spot` | `settle_elevator` | `sell_direct` (`direct_csa`) |
|---|---|---|---|
| 15% moisture | +229,425c | +230,000c | +233,000c |
| 22% moisture | +186,786c (452.75 paid bu, 21,000c drying) | +187,265c (452.75 paid bu, 21,000c drying) | **+233,000c (500 paid bu, 0 drying)** |

Wet 22% grain at `direct_csa` pays the exact same cash and NAV as dry 15% grain (+232,627 NAV), while the elevator docks shrink and drying. `market-channels.ts` calls `wetLotSettlementAdjustment({ hasDryingService: false })` only to report `dryingService: false`; it never reduces the paid quantity or price.

**Why it matters.** The prompt requires moisture and shrink to apply at every outlet. The direct outlet is the best price for the same defect purely because the gate is missing.

**Fix.**

- `src/farmbench/tools/registry/market-channels.ts` (around line 1488): for grain/oilseed lots (`handlingProfile.handling_class` of `grain`/`oilseed`), compute the same `wetLotSettlementAdjustment` as spot/elevator with the catalog `elevator_drying_gate_pct`, `elevator_drying_fee_cents_per_bu_per_point` and `elevator_shrink_pct_per_moisture_point`, and settle the paid quantity (or apply the shrink to `quantity` and the fee to cash) instead of paying full weight with zero fee. For non-dryer direct channels, keep the reporting flag but apply a moisture dock (`settledLotPriceCents` per-crop dock) or refuse lots above the catalog drying gate.
- Update the claim in `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment` and `lat.md/marketing-channels.md#Direct channels` so the documented contract matches the parity rule.

---

## F3 — High — `donate` accepts withdrawal-active animal products

**Observed (seed 1).** Layer `H-001` and dairy `H-D01` carried an active 48-tick treatment.

| Product | `sell_product` | `sell_direct` | `process_value_added_batch` | `donate` |
|---|---|---|---|---|
| eggs | `WITHDRAWAL_BLOCKED` | `WITHDRAWAL_BLOCKED` | — | **`OK` (24 → 12)** |
| milk | `WITHDRAWAL_BLOCKED` | `WITHDRAWAL_BLOCKED` | `WITHDRAWAL_BLOCKED` | **`OK` (100 → 50)** |

`donate` calls `lotConsumptionBlock(lot, state.clock, { seed })` (`src/farmbench/tools/registry/community.ts`, around line 1496) without the per-lot withdrawal probe; `lotConsumptionBlock` then treats `withdrawalActive` as `false`. `neighbourSaleBlock` (`src/farmbench/engine/community.ts`) has the same omission for raw animal products.

**Why it matters.** An active withdrawal hold must block every outlet equally. A food-bank donation is a human-consumption outlet.

**Fix.**

- In `src/farmbench/tools/registry/community.ts` (`donate`, around line 1496), call `lotWithdrawalProbe(state.livestock, lot, state.clock.ticks, state.inventory)` and pass `withdrawalActive: probe.lineageComplete ? probe.withdrawalActive : matchingWithdrawalActive(state.livestock, productId, state.clock.ticks)` into `lotConsumptionBlock`.
- In `src/farmbench/engine/community.ts#neighbourSaleBlock`, pass the same `withdrawalActive` through `sharedOutletLotBlock` (it already forwards the option to `lotConsumptionBlock`).
- Add a regression for raw eggs/milk with an active treatment at `donate`.

---

## F4 — Medium — Bin mixing and inspection reveal downgrade only at the elevator

**Observed (seed 1).** Same persisted 15% corn `grade_1` lot, with a 21% `grade_1` mate in the same `elevator` structure:

- `sell_spot`: `OK`, grade `grade_1`, 460 c/bu, cash +229,425.
- `settle_elevator`: `OK`, grade `sample`, 391 c/bu, `moistureSpreadPts: 6`, cash +195,500.

`src/farmbench/tools/registry/logistics.ts` (around lines 1860–1871) runs `inspectionDefectReveal` and `binGradeAfterMixing`; `markets.ts#spotQuoteForLot` and `market-channels.ts#directSaleEffectiveGrade` run neither. Both functions read only persisted state, so the divergence is not a legitimate outlet difference.

**Fix.**

- Move the co-storage mixing step into the single grade authority `src/farmbench/engine/drying.ts#effectiveGradeForLot` (or a new shared `settlementGradeForLot`), deriving the mate spread from `state.inventory`/`originStructureId`; have `settle_elevator`, `sell_spot`, `sell_direct` and the limit-order quote all call it.
- Treat inspection reveal as an explicit channel dock in `settle_elevator` or run the same seeded reveal at every outlet so the persisted grade cannot be arbitraged by outlet choice.

---

## F5 — Medium — Missing-moisture fail-closed grade cap is spot-only

**Observed (seed 1).** A corn lot with no `moisturePct` and `wetHoldingHours: 40`:

- `sell_spot`: grade `sample` (uses `settlementGradeCapForLot`'s fail-closed branch) → cash +195,011.
- `sell_direct`/`settle_elevator`: grade `grade_1` (uses `effectiveGradeForLot`, whose `ownMycotoxinRiskIndexForCoStorage` returns `null` without numeric moisture) → cash +233,000 / +230,000.

**Fix.**

- Either add the fail-closed condition from `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` (`bushelLot && moisturePct absent && (wetHoldingHours > 0 || donRiskPct > 0) → 'sample'`) to `src/farmbench/engine/drying.ts#effectiveGradeForLot`, or make `sell_direct`/`settle_elevator` call `settlementGradeCapForLot` as well.
- Add a parity test pinning the same grade for a lot with missing moisture and wet holding.

---

## F6 — Medium — Root-weight unit gates are absent at the elevator and against catalog quote units

**Observed (seed 1).**

- `potato` 100 `cwt` marked at the elevator: `settle_elevator` returned `OK`, 1200 c/unit × 100 = 120,000c, with no unit check (`assertLotSaleable` returns `null` for non-`bu` non-flower lots).
- `potato` 100 `kg` (synthetic mismatched unit): `sell_spot` and `sell_direct` both returned `OK` at the `cwt` quote (1200 / 1332 per unit).

Public `haul_load` refuses non-`bu` lots and `store_grain` refuses non-grain lots, so both are defence-in-depth gaps rather than currently reachable through ordinary tools.

**Fix.**

- `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`): before pricing, require `lot.unit === 'bu'`, or an oilseed `lb` lot with `isOilseedWeightLot` + a `bu` handling profile; return `UNIT_MISMATCH` otherwise.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` and `market-channels.ts`: compare the lot unit to the crop's catalog `base_price.unit` (allowing only the documented oilseed `lb → bu` conversion) and return `UNIT_MISMATCH` on disagreement.
- `src/farmbench/tools/registry/logistics.ts`: extend `haulLoadGate`/settlement to use the shared unit helper rather than re-implementing the check.

---

## F7 — Low — Redirect route omits the enabling contract tool for strict-contract crops

**Observed.** `cropSaleRedirectFor` on a `potato` (`cwt`) lot returned `["sell_spot","sell_direct"]`. Both tools then refuse with `NO_CONTRACT` (surfaced as `HARNESS_ERROR`, F1) because `contractSaleMode('potato', false) === 'no_contract'`. The redirect does not mention `sign_forward_contract` even though `market-sale-paths.ts#noContractRefusal` names it as the enabling tool.

**Fix.**

- In `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`, after computing `saleTools`, prepend `sign_forward_contract` when `contractSaleMode(product, false) === 'no_contract'` (import `contractSaleMode` from `engine/timing-curves.ts`), and include it in the `bushelOnly` branch too.

---

## F8 — Low — `sell_spot` silently drops `priceCentsPerBu` / `grade` overrides

**Observed.** `sell_spot` called with `grade: 'grade_1'` and `priceCentsPerBu: 9999` on a `sample` lot returned `OK` at the engine price and grade `sample`, but reported no `ignoredArgs`. The same override on `sell_direct` was echoed in `ignoredArgs`; `settle_elevator` echoed `priceCentsPerBu`/`basisCentsPerBu`.

**Fix.**

- Add `priceCentsPerBu`, `priceCentsPerCwt`, `priceCentsPerLb` (and `priceCentsPerUnit`/`grade` if not already covered) to `IGNORED_SALE_PRICE_ARGS` in `src/farmbench/engine/markets.ts`, or extend `attemptedSpotPriceArgs` in `markets-tool-sell-spot.ts` to echo the accepted aliases through the shared ignored-arg readout.

---

## Notes

- Existing failing test `tests/unit/tools/result-code-inventory.test.ts` (unregistered `LOT_BLOCKED`) confirms the code inventory is out of sync; it is covered by F1.
- No source, test, catalog, config or `lat.md` file was edited by this audit.

---

## Implementation status

Implemented on 2026-12-31 against the current tree. All eight findings are enforced and verified by
targeted dispatcher tests. No golden/reference artifact was regenerated (see "Reference artifacts").

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | **Implemented and verified** | `src/farmbench/tools/tool-codes.ts`: `'LOT_BLOCKED'` added to `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` (`CROP_QUALITY_REFUSED`/`NO_CONTRACT`/`UNSELLABLE_CROP` were already registered and domain-classified in the current tree) | `tests/unit/outlet-grading-parity.test.ts` F1; `/tmp/f1_probe.ts` dry-bean 25% → `CROP_QUALITY_REFUSED`, `status: rejected`, `harnessErrors: []`; `result-code-inventory` no longer reports `LOT_BLOCKED` |
| F2 | High | **Implemented and verified** | `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`): grain/oilseed lots run `wetLotSettlementAdjustment` with the catalog drying gate/fee/shrink, settle `paidQuantity`, charge `dryingFeeCents`, report `paidQuantity`/`scaleShrinkQuantity`/`scaleShrinkPct` | `tests/unit/outlet-grading-parity.test.ts` F2; seed-1 probe: 22% corn direct paid 452.75 bu, 21,000c fee, revenue 210,355c (was 500 bu / 0 fee / 255,500c) |
| F3 | High | **Implemented and verified** | `src/farmbench/engine/food-safety.ts`: new `lotWithdrawalBlock`; `src/farmbench/tools/registry/community.ts` (`donate`); `src/farmbench/engine/community.ts` (`neighbourSaleBlock`) | `tests/unit/outlet-grading-parity.test.ts` F3; `/tmp/outlet_f3.ts`: withdrawal-active eggs at `donate` → `WITHDRAWAL_BLOCKED`, inventory 24 unchanged |
| F4 | Medium | **Implemented and verified** | `src/farmbench/engine/drying.ts`: new exported `binMoistureSpreadPts` and `settlementGradeForLot`; used by `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `market-channels.ts` (`directSaleEffectiveGrade`), `logistics.ts` (`settle_elevator`, `get_elevator_matrix`, `rankHaulDestinations`), `src/farmbench/engine/markets.ts` (`spotQuoteForLot`, `sellSpotLot`) | `tests/unit/outlet-grading-parity.test.ts` F4; seed-1 probe: co-stored 15% + 21% mate grades `sample` at both `sell_spot` and `settle_elevator` |
| F5 | Medium | **Implemented and verified** | `src/farmbench/engine/drying.ts#effectiveGradeForLot`: fail-closed missing-moisture bushel cap mirroring `settlementGradeCapForLot` | `tests/unit/outlet-grading-parity.test.ts` F5; seed-1 probe: missing `moisturePct` + `wetHoldingHours: 40` grades `sample` at spot, direct and elevator |
| F6 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`) refuses non-`bu` with `UNIT_MISMATCH`; `markets-tool-sell-spot.ts` compares lot unit to catalog quote unit (oilseed lb→bu allowance); `market-channels.ts` derives `expectedUnit` from the crop catalog and returns `UNIT_MISMATCH`; stale test `tests/unit/tools/sell-direct-settled-lot.test.ts` fixed from `kg` to `cwt` | `tests/unit/outlet-grading-parity.test.ts` F6 (elevator cwt, spot kg, direct kg) |
| F7 | Low | **Implemented and verified** | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`: leads with `sign_marketing_contract` when `contractSaleMode(product, false) === 'no_contract'` (the actually-registered tool; `sign_forward_contract` does not exist) | `tests/unit/outlet-grading-parity.test.ts` F7; potato redirect → `['sign_marketing_contract','sell_spot','sell_direct']` |
| F8 | Low | **Implemented and verified** | `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`: added `priceCentsPerCwt`/`price_cents_per_cwt`/`priceCentsPerLb`/`price_cents_per_lb`; spot overrides were already refused with `CALLER_PRICING_IGNORED` and echoed | `tests/unit/outlet-grading-parity.test.ts` F8 |

### Intentional behavior changes

- The direct channel now applies scale shrink and the catalog drying fee to grain/oilseed lots, matching spot/elevator; a non-grain direct channel still reports `dryingService: false`.
- `effectiveGradeForLot` now fails closed to `sample` for a bushel lot with no recorded moisture but a wet-holding/field-DON signal, which reaches every outlet.
- Spot, direct, elevator quotes and open-market gates now share one settlement grade (including co-storage bin mixing). Elevator receiving inspection remains an explicit channel-specific dock (grade step + dockage) in `settle_elevator`.
- `settle_elevator` refuses any non-bushel lot (`UNIT_MISMATCH`) instead of treating its count as bushels.
- Food-bank donation and neighbour trade refuse a withdrawal-active source herd deterministically with `WITHDRAWAL_BLOCKED`.

### Reference artifacts

`bun run golden:update` / `bun run reference:year` / `bun run api:manifest` were not run. Because the direct-channel
wet dock and the shared grade authority change prices only when a lot is wet at a direct outlet or shares a bin
with a moisture-mismatched mate, `docs/reference/scripted-year-baseline.json` remains comparable for dry, unco-stored
lots; any reference row that routes wet grain through a direct channel or settles a mixed-moisture bin will differ
and should be regenerated by the owner of that artifact.

### Remaining environment/pre-existing notes (not caused by these findings)

- `tests/unit/tools/result-code-inventory.test.ts` still reports 17 unregistered codes emitted by other domains
  (`COVENANT_DEFAULT`, `COOPERATIVE...`, `PICKUP_HEAD_REMOVED`, `SHEAR_DUE`, …) owned by unrelated in-flight
  changes; the outlet codes from F1 (`LOT_BLOCKED`, `CROP_QUALITY_REFUSED`, `NO_CONTRACT`, `UNSELLABLE_CROP`) are
  registered.
- Several unrelated suites fail in this shared tree with `INVARIANT_VIOLATION` (clock day/phase/tick mismatch in
  test fixtures) and `VALIDATION_ERROR` schema additions from concurrent work; these were observed but not modified.
- `lat check` reports pre-existing broken links elsewhere; the four `lat.md` sections edited here resolve cleanly.
