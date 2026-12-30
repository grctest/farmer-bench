# Consequence audit — storage, cold chain and quality cascade

Static audit of `prompts/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md`.
Re-derived source-first from the current tree on 2026-12-28. Prior report files in this
folder were replaced (the prior pass recorded only a static anchor-verification
placeholder and no findings; see "Resolved since prior audit" in
[findings-and-fixes.md](findings-and-fixes.md)).

## Run identity

Settings prescribed by the prompt for any future fixed-seed probe. **No probe was
executed in this pass** (see Method).

| Knob | Prompt value | Current-code note |
|---|---|---|
| Seed | `1`, repeat `2` and `3` | `systemSeed` / `uniform` are deterministic per seed, system, day and id |
| Ruleset | `realism_v1` | `resolveRunConfig` hardcodes `rulesetId: 'realism_v1'` (`src/farmbench/engine/run-config.ts`) |
| Opening scenario | `standard` | `CANONICAL_OPENING_ID` |
| Observability | `full` | — |
| Livestock detail | `herd` | **Override required**: `resolveLivestockDetail()` defaults to `individual`; `herd` must be passed explicitly |
| Perturbation | `baseline` | — |
| Difficulty | `standard` | — |
| Stance | `pragmatist` | — |
| Horizon | 365 days; 730 for long storage | `DAYS_PER_CROP_YEAR = 365`, `clockAtTick` rolls `yearIndex` without clearing inventory |
| Spatial / realism | `realism_v1` 1 m zones + grid | `resolveSpatialConfig` default `cellM: 1` |

## Evidence classes

- **source-verified** — checked against definitions, callers and readers in the current
  `src/` tree. Every material claim in this report is `source-verified` unless labelled
  otherwise.
- **committed-artifact** — stated by `lat.md/`, `README.md`, `CHANGELOG.md` or the prompt;
  context only.
- **runtime-probed** — none. No fixed-seed dispatcher probe, test, lint, typecheck,
  `lat check`, full check or live provider was run in this pass.
- **historical** — prior audit material retained only to track resolution.

## Overall verdict

**Partially functional.**

- **Technical support (source-verified): Partially functional.** Every product path in
  the prompt's matrix has a persisted carrier and at least one live reader at a sale or
  disposal gate: grain (`wetHoldingHours`/`moisturePct` → `effectiveGradeForLot`), milk
  (`tankTempC`/`settled SCC`/`pickupMisses` → `milkOutletBlock`), forage
  (`moisturePct`/`combustionRiskPct` → `forageLotSaleBlockReason`), produce
  (`storageLossPct`/`chillingPct` → `effectiveGradeForLot`), flowers
  (`flowerQuality`/`flowerCoolingGate` → florist settlement), honey
  (`honeyGrade`/`lotHoldUntilTick` → `apiarySaleBlocked`), fish (`grade` →
  `FISH_GRADE_MULTIPLIER` + `fishLotConsumptionBlock`), and cross-outlet
  (`lotConsumptionBlock`/`sharedOutletLotBlock`). Four verified gaps remain:
  1. **High** — the live `effectiveGradeForLot` mycotoxin/bruise/chilling ceiling is
     consumed by spot/elevator/direct/specialty but **not** by the donation, neighbour,
     feed-diversion, salvage, insurance or collateral gates, and not by
     `refusedLotNavHaircutCents`; a lot spot/elevator grades `sample` is accepted at
     weaker outlets and sits at full book value in NAV.
  2. **High** — manual egg collection (`manage_livestock action=collect`) stamps
     `quarantined`/`hazardAssay: 'contaminated'` but never writes `eggContaminationPct`,
     so `eggLotContaminationShare` is 0, the advertised cure `dispose_contaminated_eggs`
     returns `LOT_NOT_CONTAMINATED`, and the gate falls through to the generic
     `sample_lot` refusal. (The automated collector does write the stamp.)
  3. **Medium** — egg lots carry `storageQuality.storedYearIndex/storedDay` but no
     nightly holding-time/staleness writer or buyer read exists; only contamination is
     enforced, so eggs never go stale in the model.
  4. **Low** — the persisted `InventoryLotState.sourcePondId` fish stamp is write-only:
     nothing resolves a fish lot back to its pond, contrary to its type comment, and the
     fish grade is frozen at harvest.
- **Economic result: Not re-probed.** Source-derived only. Ledger and NAV anchors exist
  for drying fees (`dry_batch` once-keyed storage + fuel postings), aeration
  (`utilities`/`cash`), forage spoilage/combustion write-offs, post-harvest shelf-life
  write-downs, contaminated-egg disposal, refused-lot disposal, elevator settlement
  tickets and the holding/forced-liquidation NAV (`computeNav`, `forcedLiquidationNav`).
  No numeric result is claimed without a probe.

## Product coverage summary (prompt section 2)

| Product | Persisted failure carrier | Live reader at outlet | Verdict |
|---|---|---|---|
| Grain | `wetHoldingHours`, `moisturePct`, `grainTemperatureC`, `donRiskPct`, `coStoredMateRiskIndexes` | `effectiveGradeForLot` → spot/elevator/direct; `assertLotSaleable`; `mycotoxinRiskIndex` | ⚠️ alternate outlets miss the live grade ceiling |
| Milk | `tankTempC`, `pickupMisses`, `milkFatPct`/`milkProteinPct`/`scc`, settled `grade` | `milkOutletBlock` → `sell_product`; `milkAndBlock` at collect | ✅ |
| Eggs | `eggContaminationPct`, `quarantined`, `origin.herdId` | `lotConsumptionBlock` → all outlets | ⚠️ manual-collect stamp gap; no staleness clock |
| Forage | `moisturePct`, `combustionRiskPct`, `storageId`, `foragePriceFactor` | `advanceForageNight`, `forageLotSaleBlockReason`, `forageAlerts` | ✅ |
| Fruit/produce | `storageLossPct`, `chillingPct`, `bruisePct`, `gradedShelfLifeDays` | `effectiveGradeForLot`, `postharvestProduceGrade`, `advancePostharvestNight` | ⚠️ same alternate-outlet ceiling gap |
| Flowers | `flowerQuality`, cooler binding, `storageLossPct` | `flowerLotCoolingGate`, `persistedFlowerSaleGrade`, `bushelOnlyLotBlock` | ✅ |
| Honey | `honeyGrade`, `lotHoldUntilTick`, colony `honeyWithdrawalUntilTick` | `apiarySaleBlocked`, `lotHoldActive` | ✅ (harvest-time grade snapshot) |
| Fish | `grade` (from `fishPondStatus`/`fishGrade`), `sourcePondId` | `fishLotConsumptionBlock`, `fishLienSaleGuard` | ⚠️ `sourcePondId` write-only |
| Cross-outlet | `grade`/`quarantined`/`lotHoldUntilTick`/`residueTestResult` | `sharedOutletLotBlock`, `lotGradeHoldQuarantineBlock` | ⚠️ see Finding F-01 |

## Coverage caveats

- No runtime probe was authorized, so every "deterministic" and "730-day" claim is a
  source-derived assertion, not a measured result.
- `forage.ts#baleForage` is an internal (non-exported) helper reached through
  `manage_forage` bale work orders and the baling completion path; it exists and is
  reachable, but is not a public export.
- `sourcePondId` and `productExpiryDay` were found to be write-free/read-free respectively;
  they are recorded as findings/caveats rather than treated as implemented gates.
- `effectiveGradeForLot` is a pure read-time computation; unless `lot.grade` (or
  `refusalReason`) is mutated at Night it is not persisted, which is the root of F-01.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read `lat.md/*.md` (non-test), root `README.md`/`CHANGELOG.md`, and used
  `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the implementation map.
- Read the storage, drying, postharvest, forage, dairy, apiary, flower, fish, food-safety
  and sale source before consulting any prior results.
- Resolved every prompt-cited source symbol against the current tree; see
  [verification.md](verification.md).
