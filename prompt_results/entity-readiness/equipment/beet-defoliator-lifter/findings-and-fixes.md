# Findings and fixes — `beet_defoliator_lifter`

Ranked Critical / High / Medium / Low. Every finding names the exact current source authority to change, the stage it affects, its evidence class, and a paired positive/negative regression scenario. No source was modified by this audit.

| ID | Severity | Status | Stage | Title | Evidence class |
|---|---|---|---|---|---|
| BEET-AUD-01 | Medium | Open (re-verified current) | 10, 12, 13 | Co-op "contract-only" sugar beet is a 0.8 spot fallback, not a hard gate | source-verified |
| BEET-AUD-02 | Medium | Open (re-verified current) | 6, 10, 12 | Pre-lift full-clamp preflight prices bushel structures only; a full weight clamp does not block lifting | source-verified |
| BEET-AUD-03 | Medium | Open (re-verified current) | 11, 13 | Used purchase mints NAV at ≈41% of the 4,462,500¢ price paid | source-verified arithmetic |
| BEET-AUD-04 | Medium | Open (new this audit) | 10, 13 | Defoliation is not a bookable work order; only the lift is settled | source-verified |
| BEET-AUD-05 | Low | Open (new this audit) | 5 | `combine` calibration is stamped on the beet set but never consumed; no defoliator/lifter/cleaner settings exist | source-verified |
| BEET-AUD-06 | Low | Open (new this audit) | 2 | `liftingWindowRefusal` compares an absolute ordinal with a within-year window end | source-verified |

---

## BEET-AUD-01 — Co-op "contract-only" sugar beet is a 0.8 spot fallback, not a hard gate

**Severity:** Medium. **Status:** Open, re-verified in current source (prior `BT9-COOP-GATE` / prompt BEET-01 was only "historical, not re-verified").

**Claim.** The prompt's premise is that sugar beet is co-op-contract-only and that the gate is enforced before lifting and before settlement. Current source places `sugar_beet` in `CONTRACT_DISCOUNTED_CROPS` and `CONTRACT_FALLBACK_AUTHORISED_CROPS` (`src/farmbench/engine/timing-curves.ts`), and `contractSettlementMode` returns `spot_fallback` for an uncontracted beet lot. `src/farmbench/engine/crop-completion-harvest.ts` applies `CONTRACT_FALLBACK_FACTOR = 0.8` to the harvest lot's `valueFactor`/`contractFactor`; `src/farmbench/engine/observe.ts` publishes a `CONTRACT_FALLBACK_APPLIED` alert whose text says "no open contract: harvest and sale still work at the 0.8x spot/feed fallback, not a hard gate". `lat.md/crop-operations.md` also states "sugar beet falls back to 0.8x spot". So the behavior is deliberate and documented, but it is *not* the gate the prompt describes: an agent can lift and settle beet with no co-op contract at a 20% haircut.

**Evidence.** `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#CONTRACT_FALLBACK_AUTHORISED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/crop-completion-harvest.ts` (lines 955–961, 1370, 1478–1479); `src/farmbench/engine/observe.ts` (lines 516–535, 1976); `lat.md/crop-operations.md` (line 74).

**Fix.** `src/farmbench/engine/timing-curves.ts#contractSettlementMode` and `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` — either (a) add `sugar_beet` to `CONTRACT_SALE_STRICT_CROPS` so `contractSaleMode` returns `no_contract` and the harvest/lift handler refuses with `NO_COOP_CONTRACT` + `enablingTool: sign_marketing_contract`, or (b) if the soft fallback is the intended product decision, correct the prompt/design doc vocabulary from "contract-only gate" to "contract-discounted crop" everywhere an agent could rely on it. Do not silently leave both claims live.

**Regression scenarios.**
- Positive: a beet harvest order with a signed, open co-op contract settles at the full graded value factor; a lift attempted without one is refused (or explicitly disclosed as a 0.8 fallback before any pass is booked).
- Negative: an uncontracted beet lift/sale must not earn the contracted band; a contracted lot must not be haircut by the fallback.

---

## BEET-AUD-02 — Pre-lift full-clamp preflight prices bushel structures only

**Severity:** Medium. **Status:** Open, re-verified in current source (prior `BT9-CLAMP-PREFLIGHT` / prompt BEET-02 was only "historical, not re-verified").

**Claim.** The harvest-completion `BIN_FULL` guard in `src/farmbench/engine/crop-completion-harvest.ts` filters `structure.capacityUnit === 'bu'` and computes `expectedLotBushels` only when `stand.yieldUnit === 'bu'` or an oilseed bushel weight exists. Sugar beet has `yield_ceiling.unit = 't'` and no test weight, so `expectedLotBushels === null` and the guard never fires for a beet lift. A full root clamp (weight capacity, `capacityUnit: 'cwt'`/kg) therefore does not block lifting and does not produce the `BIN_FULL` notice or requeue the order. Separately, `src/farmbench/tools/registry/storage.ts#rootMoveResult` *does* enforce weight-limited clamp capacity for storage transfers, which shows the weight path exists but is not consulted at lift acceptance.

**Evidence.** `src/farmbench/engine/crop-completion-harvest.ts` lines 680–737; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (pure `max(0, capacity − used)`) and `#storedQuantityInStructure`; `src/farmbench/tools/registry/storage.ts#rootMoveResult` (lines 766–795); `src/farmbench/catalog/data/crops/sugar_beet.json` (`yield_ceiling.unit: 't'`).

**Fix.** Extend `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` so the full-structure preflight also evaluates root-weight clamps: derive expected root quantity in `cwt`/kg from `biologicalYieldPerAcre × field.acres`, sum `rootOccupancyCwt` against weight-capacity structures via `storageCapacityAvailable`, and emit `CLAMP_FULL` with `enablingTool: sell_root_crop` / `build_root_storage` and requeue with the stand intact, mirroring `BIN_FULL`.

**Regression scenarios.**
- Positive: a lift into a full weight-limited root clamp is refused with `CLAMP_FULL`, the stand and ledger are untouched, and the order requeues with an actionable enabling tool.
- Negative: a clamp with free weight capacity accepts the lift and the sugar/tare grade is unchanged by the preflight.

---

## BEET-AUD-03 — Used purchase mints NAV at ≈41% of price paid

**Severity:** Medium. **Status:** Open, re-verified current (prior `BT9-USED-NAV`).

**Claim.** `buy_machine {used:true}` debits the catalog used price 4,462,500¢ (`src/farmbench/tools/registry/machinery.ts`, `costCents` at line 890) but stamps `fullConditionValueCents = equipment.purchase_price_cents` (8,500,000¢), `condition = 58`, `engineHours = 2000`, and `resaleValueCents = realisticResaleValueCents(...)` (lines 1162–1196). Source arithmetic: `resaleValueAtCondition = 8,500,000 × 0.58 = 4,930,000`; `wear = 2000/5000 = 0.40`, `age = floor(2000/1000) × 0.05 = 0.10` → `4,930,000 × 0.50 = 2,465,000`; haircut 0.25 → **1,848,750¢**. `src/farmbench/engine/scoring.ts#collectRawSums` prices machinery at `machine.resaleValueCents`, so the agent's NAV falls ≈2,613,750¢ the instant the used set is bought. This is not a double charge (no cash is minted), but it materially misleads the buy/lease/hold economic decision for this set.

**Evidence.** `src/farmbench/tools/registry/machinery.ts` lines 890–892, 1162–1196, 1250–1280; `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#resaleValueAtCondition`, `#fullConditionValueCents`; `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`; `src/farmbench/engine/scoring.ts#collectRawSums` (lines 780–783).

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` — for an acquired used unit, stamp the full-condition basis at the *used* price (`costCents`) rather than the new price, and let condition/hours/haircut depreciate from that basis (or record `purchaseCostCents` as the NAV floor at acquisition). Keep the single-writer `withRecomputedResale` seam so wear/repair remain consistent.

**Regression scenarios.**
- Positive: a used unit bought at 4,462,500¢ opens at a NAV consistent with that price and its condition/hours, and an immediate `sell_machine` reconciles to the published quote with no unexplained second haircut.
- Negative: buying used must not create or destroy NAV beyond the disclosed price/condition/hours basis; a new-vs-used NAV comparison must show only the published discount.

---

## BEET-AUD-04 — Defoliation is not a bookable work order

**Severity:** Medium. **Status:** Open, new this audit.

**Claim.** The catalog identity is "Beet defoliator + lifter set", but `EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts`) has no `defoliate` operation and the set's only capability is `harvest`. `src/farmbench/engine/crop-completion-harvest.ts` comments that "Defoliation has no work-order kind in the order schema" and instead charges a 6% `lifterBreakagePct` scope-reject when the harvest is not done by a beet/lifter implement (line 1275–1287). `applyCropWorkOrderCompletion` routes `harvest_crop` to `applyHarvestCompletion`; `applyFieldOperationCompletion` handles construct/haul/tile/cover/forage/till/mulch/roll/weed/stone_pick/bale_straw but never defoliation. So the "defoliator" half of the set has no separate, schedulable, settled pass; only the lift is booked.

**Evidence.** `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`; `src/farmbench/catalog/data/equipment.json` line 908 (`capabilities: ["harvest"]`); `src/farmbench/engine/crop-completion-harvest.ts` lines 1275–1287; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.

**Fix.** Add a `defoliate` operation to `EQUIPMENT_OPERATIONS` and the set's `capabilities`, a `defoliate_crop` work-order effect, and a `applyDefoliationCompletion` branch in `src/farmbench/engine/crop-completion.ts` / `src/farmbench/engine/crop-operations.ts` that stamps the defoliation history/topping quality and feeds the existing sugar/tare calculation; ensure the lifecycle work-rate/hours accrue to the set. If the 6% scope-reject is meant to stand in for missing defoliation, disclose it explicitly in the tool description and observation rather than only in a source comment.

**Regression scenarios.**
- Positive: a booked defoliation pass at the published 3 m / 2.5 ac/h rate stamps persisted defoliation state and improves the subsequent lift grade relative to an undefoliated field.
- Negative: a beet lift with no defoliation and no scoped lifter still takes the published scope-reject penalty, and a defoliation order on a non-beet field is refused.

---

## BEET-AUD-05 — `combine` calibration stamped on the beet set but never consumed

**Severity:** Low. **Status:** Open, new this audit.

**Claim.** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` maps `capability 'harvest' → kind 'combine'`, so buying/leasing the beet set with the calibration kit (or by default) stamps `calibrationDays.combine` at a 365-day interval (`src/farmbench/engine/calibration.ts#CALIBRATION_KINDS/#CALIBRATION_INTERVAL_DAYS`). But `src/farmbench/engine/machinery-system.ts#regimeFuelUplift` applies the `combine` overdue uplift only when `isCatalogCombine(machine)` is true (kind `combine` or a grain tank), and `applyCalibrationConsequences` has no `overdue('combine')` branch. The beet set is `kind: 'specialist'` with `grain_tank_bu: null`, so the stamp is dead: no fuel effect, no quality effect, and no defoliator-height/lifter-depth/cleaner tolerance is modeled anywhere. Stale `tyres` calibration still produces a notice through the general branch.

**Evidence.** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (lines 324–339); `src/farmbench/engine/calibration.ts` lines 39–91, 280–281, 375–389; `src/farmbench/engine/machinery-system.ts#regimeFuelUplift` (lines 979–1019), `#isCatalogCombine` (939–947), `#applyCalibrationConsequences` (1215–1478).

**Fix.** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` — stop stamping `combine` for specialist root harvesters (gate on a catalog `kind === 'combine'` or an explicit per-kind capability map). If defoliator/lifter settings are to be modeled, add a `beet_lifter` calibration kind with a tolerance-based consequence in `#applyCalibrationConsequences` and a persisted setting seam; otherwise remove the misleading stamp and disclose that no defoliator-height/lifter-depth/cleaner calibration exists.

**Regression scenarios.**
- Positive: a specialist beet lifter has no dead `combine` calibration stamp; an agent reading `get_machinery_status` sees only calibration kinds the machine actually uses.
- Negative: a real grain combine still stamps and consumes the 365-day `combine` fuel uplift, so the fix does not regress grain harvest.

---

## BEET-AUD-06 — `liftingWindowRefusal` compares an absolute ordinal with a within-year window end

**Severity:** Low. **Status:** Open, new this audit.

**Claim.** `src/farmbench/tools/registry/machinery.ts#liftingWindowRefusal` computes `availableOrdinal = dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays` (absolute, year-indexed) and compares it directly with `window.endDay` from `cropCalendarWindow`, which is a within-year run day (`sugar_beet`: 263–319, `year_offset: 0`). In the one-year benchmark horizon `yearIndex` is 0 and the comparison is correct. In any multi-year continuation, `availableOrdinal` for `yearIndex >= 1` always exceeds `window.endDay`, so every lead-time beet order would be refused `OUTSIDE_LIFTING_WINDOW` even when the arrival lands inside that year's lifting window. This is a latent guard bug rather than a current-horizon blocker.

**Evidence.** `src/farmbench/tools/registry/machinery.ts#liftingWindowRefusal` lines 182–217; `src/farmbench/catalog/crops.ts#cropCalendarWindow` lines 275–287; `src/farmbench/engine/machinery.ts#dayOrdinal` lines 688–696; `src/farmbench/catalog/data/crops/sugar_beet.json` lines 45–58.

**Fix.** Normalize both sides to the same coordinate: compare `((availableOrdinal - 1) % 365) + 1` with `window.endDay`, or add `state.clock.yearIndex * 365` to `window.endDay`/`startDay` before comparing. Keep the `enablingTool: 'end_day'` payload and the `availableYearIndex` reporting consistent with the normalized value.

**Regression scenarios.**
- Positive: in year 1, an order whose 42-day arrival falls on day 300 is admitted as within the sugar-beet window.
- Negative: an order whose arrival is after day 319 in any year is still refused with `OUTSIDE_LIFTING_WINDOW` and an actionable `enablingTool`.

---

## Resolved since prior audit (not re-reported)

- `BT9-COLD-CAP` (uncapped cold-exposure NAV loss) — resolved by `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` enforced in `applyMachineColdExposure`.
- `COMMON-06`, `COMMON-08`, invariants-at-effect-boundary, `F-EQ-02` odometer, and the lifting-window refusal at buy/lease — all verified present in current source (see README).
- `BT9-COOP-GATE` and `BT9-CLAMP-PREFLIGHT` were "historical, not re-verified" in the prior pack; they are now re-verified as current and renamed `BEET-AUD-01` / `BEET-AUD-02`.
