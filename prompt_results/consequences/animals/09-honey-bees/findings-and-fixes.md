# Findings and fixes — honey bees

All findings are source-derived. None is a runtime claim.

## BE-01 — High — no live hive-resale or disposal path

- **Finding:** `hive_value_cents = 25000` is charged only at `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` (`establish`), and `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` writes down stored honey grade through `HONEY_GRADE_BOOK_CENTS`. No `sell_hive`, colony disposal or salvage handler exists in `TOOL_REGISTRY`, so a weak or winter-killed colony cannot be liquidated and its residual value is only a NAV adjustment, not a realized cash/disposal consequence.
- **Fix:** Add `manage_bees action=dispose_colony/sell_hive` that consumes the persisted `ColonyState` grade/health, posts a bounded disposal cost and a distressed sale or write-off exactly once through `postLedgerEntry`, and removes the colony while retaining `apiaryColonyHighWater`.
- **Positive regression:** A healthy, queenright colony disposed deliberately realizes a published, non-premium residual value and posts one ledger entry.
- **Negative regression:** A starved, mite-loaded or queenless colony cannot realize prime hive value or be relabeled; its id is never reused and no cash is minted.

## BE-02 — Low — `apiaryObservationProjection` has no live caller

- **Finding:** `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` computes an apiary projection but a source-wide search finds no caller. `get_apiary_quality` builds its readout inline in `src/farmbench/tools/registry/foundation.ts#apiaryQuality`, so observation is live; this is helper/doc drift only.
- **Fix:** Either call `apiaryObservationProjection` from `apiaryQuality` as the single readout source, or remove the helper and its prompt anchor.
- **Positive regression:** A healthy colony's projection and `get_apiary_quality` readout agree on grade, split readiness and winter risk.
- **Negative regression:** A mite-loaded colony's projected damage gate matches the observed 0.5 threshold and treatment window, with no divergent hidden projection.

## BE-03 — Medium — no apiary fire or syrup/treatment spill mutation

- **Finding:** `src/farmbench/engine/bees.ts#createApiarySystem` reads `wildfire_smoke` into a smoke index, so smoke taint and forage suppression are live, but no writer ties an apiary/structure fire or a syrup/treatment/chemical spill to colony health/population, yard state or a liability. The prompt asks to record this gap explicitly rather than infer one from smoke taint.
- **Fix:** Add a seeded apiary incident handler mutating the affected colonies and honey lots, posting bounded cleanup/liability via `postLedgerEntry` and publishing an `enablingTool` in `apiaryAlerts`.
- **Positive regression:** Paid containment/cleanup limits colony and honey loss and posts once.
- **Negative regression:** An unmitigated apiary fire or treatment spill produces real colony loss and taint that persist; no phantom extraction or free cleanup appears.

## Verified as current (not findings)

- Catalog identity: `bees`, `units: "<=30 colonies"`, `housing: "apiary"`, `feed: ["sugar-syrup"]`, products `honey_extracted` and `pollination`; apiary catalog documents mite/queen/winter/pollination values. Committed artifact.
- `buyLivestock` rejects `speciesId: 'bees'` with `USE_APIARY_TOOL` and enabling tool `manage_bees action=establish`; colonies are never bought through livestock. Source-verified.
- `allocateColonyId`/`withColonyHighWater` allocate monotonic `B-<n>` ids from live ids plus persisted `apiaryColonyHighWater`, preventing winter-loss id reuse. Source-verified.
- `updateColony` applies `MITE_HEALTH_DEBIT_PER_TICK = 0.5` only above `MITE_HEALTH_DEBIT_THRESHOLD = 0.5`, recovers +1 at/below, clamps mite to ≤1 and health to ≥0; the threshold lives in its own dependency-free module. Source-verified.
- `varroaSeasonFactor`, `FORAGE_DEARTH_GRACE_TICKS = 28`, `FORAGE_DEARTH_HEALTH_PER_TICK = 0.25`, queen failure `0.175`/year and `queenless_population_loss_per_week = 0.075` are live in the apiary Night system, with requeen recovery 25 days. Source-verified.
- `settleApiaryWinterAndStorage` assesses accumulated deficit at `day === 365 && night` and at the nectar-season start, applies starvation between assessments, and settles smoke taint and honey storage from `advanceHoneyStorage`/`apiaryStorageQuality`. Source-verified.
- `splitGate` requires queenright, ≥10,000 population, health ≥ `SPLIT_MIN_HEALTH_PCT = 50`, no withdrawal, ≥5 kg syrup and adequate season; `APIARY_CHORE_PHASE_CAP = 8` bounds direct-charge bee chores. Source-verified.
- `contractBloomSpray` derives breach from an applied `spray_field` work order rather than a caller label; pollination settlement uses `POLLINATION_BOOKING_FEE_SHARE = 0.25` when no colonies are delivered and is validated by `assertApiaryContracts`. Source-verified.
- `honeyGrade`/`honeyGradeFromHiveState`, `driftExposureForPlacement`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField`, `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45`, `harvestCapacity`, `buyerStanding`, `buyerChannelGate` and `beekeeperFallout` are live state-derived gates. Source-verified.
- `honeyTradeBlocked` is called from both `invokeApiaryTool` and `sellLivestockProduct`, and caller grade/standing/moisture args are ignored. Source-verified.
- `get_apiary_quality` is live via `foundationToolEntries` → `apiaryQuality`, publishing grade, standing, withdrawal, split readiness, winter risk, mite dynamics, drift exposure, storage quality and an enabling tool; `apiaryAlerts` feeds `buildObservationTail`/`buildObservation`. Source-verified.
- `resolveHoneyOversupply`, `HONEY_OVERSUPPLY_DISCOUNT_SHARE = 0.25` and `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK = 3` are live economics; `computeNav` carries `honeyGradeCents` from `HONEY_GRADE_BOOK_CENTS`. Source-verified.
- Settlement is single-path: `postLedgerEntry`, `assertLedgerBalanced`, `reconcileNavBreakdown`, `assertNavBreakdownReconciles`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`. Source-verified.
- Year rollover via `advancePhase` clears no apiary colony, high-water mark, contract, standing, grade or ledger in the audited chain. Source-verified.
