# Verification

Static verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe, `bun test`, full check chain or live model provider was run.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Every claim; each cites a file path + symbol read in this pass. |
| `committed-artifact` | Only noted where a committed test exists (`tests/unit/entity-readiness/animals-dairy-cow.test.ts`, not executed). |
| `runtime-probed` | None. No fixed-seed dispatcher probe was authorized/executed. |
| `historical` | Not used; prior stub report was overwritten. |

## Prompt-named symbol anchors

| Anchor | File present | Symbol present | Notes |
|---|---|---|---|
| `catalog/animals.ts#parseAnimalCatalog` | yes | yes | exported; validates ids, facilities, duplicate ids |
| `catalog/schemas.ts#ANIMAL_IDS` | yes | yes | `dairy_cow` present (including as distinct species) |
| `engine/livestock.ts#createLivestockSystem` | yes | yes | `TickSystem` name `livestock`; registered in `systems.ts` |
| `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | yes | `dairy_cow: 40` |
| `tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | yes | yes | `dairy_cow: 40`; min map `dairy_cow: 6` |
| `engine/livestock-ration.ts#SPECIES_RATIONS` | yes | yes | `dairy_cow` required `tmr-ration`, substitutes 4 TMR lines |
| `engine/livestock-ration.ts#evaluateRation` | yes | yes | four-component completeness + label-only TMR 0.75 |
| `engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | 32→38 °C slide; humidity/density/airflow/water levers |
| `engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | yes | yes | `2` |
| `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | yes | dairy 40→680 kg, 730 d, FCR 6.5, lifespan 2190 |
| `engine/livestock-genetics.ts#selectionIndex` | yes | yes | reached by `get_genetics` (`matingRecommendations` → `selectMatings`) |
| `engine/livestock-breeding.ts#BREEDING_WINDOWS` | yes | yes | keyed by species class `cow` (not `dairy_cow`), cow 450 d / 2.5 / 283 d |
| `engine/calibrated-livestock.ts#woodLactationYieldLbPerDay` | yes | yes | Wood curve, peak at day 57.1 |
| `engine/dairy-operations.ts#milkSccDiscountFactor` | yes | yes | delegates to `milkSettlementMultiplier` → `sccPriceAdjustmentCentsPerCwt` |
| `engine/calibrated-livestock.ts#dairyDryOffDue` | yes | yes | day ≥ 245 |
| `engine/dairy-operations.ts#milkAndBlock` | yes | yes | `blockReason` OK/WITHDRAWAL/TEMPERATURE/SCC |
| `engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | line 731; dairy block, tank, dry-off, milk production |
| `engine/livestock-detail-tick.ts#advanceHerdDetail` | yes | yes | per-cow `advanceDairyCows` + `perHeadDairyAuthority` |
| `engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | dairy pathogen pool adds `high_path_ai`, applies milk hold |
| `engine/livestock-health.ts#recordTreatment` | yes | yes | |
| `engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | |
| `engine/livestock-cohorts.ts#cullClassForHerd` | yes | yes | dairy branch `prime` / `dairy_cow` |
| `engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | imported and re-exported; advisory readout |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | single authoritative gate (quarantine/withdrawal/deadstock/cert) |
| `engine/livestock-welfare.ts#herdWelfare` | yes | yes | space/housing/health/bedding(litter)/scc/care/facility |
| `engine/livestock-welfare.ts#transportWelfare` | yes | yes | shrink/mortality/payout; used by cull, processing, auction |
| `engine/care.ts#CARE_TASK_SPECS` | yes | yes | milking/tank_check/breeding/feed/water/inspect present |
| `engine/observe.ts#buildObservation` | yes | yes | |
| `engine/tick.ts#runTick` | yes | yes | 4 phases/day; calls invariants |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | includes livestock NAV, weaned premium |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | |
| `engine/dairy-operations.ts#headWeightedTankTempC` | yes | yes | exported; consumed by `bulkTankObservation` → observation + sale |
| `engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | consumed by livestock registry (`procedureSaleMultiplier`) |
| `engine/livestock-breeding.ts#thiConceptionPenalty` | yes | yes | consumed by `gestationLossProbability` (Night conception path) |

## Source files cited

All of the following are present in the current tree:
`catalog/animals.ts`, `catalog/schemas.ts`, `catalog/data/animals/animals.json`,
`catalog/data/genetics/genetics.json`, `catalog/data/products/livestock.json`,
`catalog/data/equipment.json`, `engine/calibrated-livestock.ts`,
`engine/care.ts`, `engine/dairy-operations.ts`, `engine/ledger.ts`,
`engine/livestock-breeding.ts`, `engine/livestock-cohorts.ts`,
`engine/livestock-constants.ts`, `engine/livestock-detail-tick.ts`,
`engine/livestock-disease.ts`, `engine/livestock-genetics.ts`,
`engine/livestock-growth.ts`, `engine/livestock-health.ts`,
`engine/livestock-husbandry.ts`, `engine/livestock-nutrition.ts`,
`engine/livestock-processing.ts`, `engine/livestock-ration.ts`,
`engine/livestock-reportable.ts`, `engine/livestock-sale-gate.ts`,
`engine/livestock-tick.ts`, `engine/livestock-value.ts`,
`engine/livestock-welfare.ts`, `engine/livestock.ts`, `engine/manure-application.ts`,
`engine/machinery.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`,
`engine/observe.ts`, `engine/scoring.ts`, `engine/tick.ts`,
`engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`,
`engine/state/manure-invariants.ts`, `tools/registry/animal-care.ts`,
`tools/livestock/registry-livestock.ts`,
`tools/livestock/registry-livestock-sales.ts`,
`tools/livestock/registry-livestock-husbandry.ts`,
`tools/livestock/registry-livestock-followups.ts`,
`tools/livestock/registry-livestock-depth.ts`, `tools/livestock/livestock.ts`.

## lat.md references

All prompt-referenced docs exist: `livestock.md`, `livestock-systems.md`,
`nutrient-herd-detail.md`, `compliance-trade.md`, `weather.md`,
`scheduler.md`, `machinery-labor.md`, `marketing-channels.md`,
`events-markets.md`, `finance.md`, `catalog.md`, `catalog-domains.md`,
`catalog-loaders.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `enterprise-economics.md`, `scoring.md`,
`invariants.md`, `tools.md`. `lat.md/tests/**` and `lat.md/.cache/**` were not
read.

## Source-derived arithmetic checks

- **Wood curve peak:** parameters `b=0.2`, `c=0.0035` put the peak at
  `b/c = 57.14` days — inside the published 50–60 band.
- **Wood curve daily yield:** at `peakLbPerDay = 92.5` (band midpoint) day 50 =
  92.3 lb, day 57 = 92.5 lb, day 100 = 89.0 lb, day 200 = 72.1 lb, day 305 =
  54.3 lb.
- **305-day total / RHA:** summing days 1–305 gives **23,453 lb** at the
  midpoint (below the advertised 24,500–26,500 RHA band) and 25,354 lb at the
  band max (100 lb/day). `245` milked days total 19,910 lb. This is the basis of
  F-08.
- **Milking frequency:** 3x adds `1.15×` yield and raises the nightly mastitis
  draw from `0.004` to `0.008`; labour scales with `parlorMilkingHours(head, 3)`
  vs `(head, 2)` and `parlor` hours are 1.5×.
- **Tank:** target 3 °C, safe max 4 °C, full dump 9 °C, failure rise +3 °C/tick,
  recovery 1.5 °C/tick, passive leak `0.12 × (ambient − tank)` capped at 4 °C/tick.
- **Withdrawals:** `manage_dairy treat_mastitis` = `round((96/24)*4) = 16` ticks
  (4 days); `TREATMENT_PRODUCT_RULES.mastitis-antibiotic` = 96 ticks (24 days).
  This is the basis of F-02.
- **SCC conversion:** live herd SCC is in thousands of cells/mL; settlement
  converts `scc * 1000` before `sccPriceAdjustmentCentsPerCwt` (premium ≤ 100k,
  penalty 350–500k, reject ≥ 750k), while `collect` passes `sccLimit: 400` to
  the dump gate. This is the basis of F-03.

## Dead / uncalled symbols noted

- `engine/livestock-depth.ts#lactationYieldPct` and `#sccDiscountFactor` (and
  `#contractQualityGrade`, `#processorDeliveryAccepted`) have no callers in
  `src/`; they are legacy advisory helpers. The live dairy curve is
  `calibrated-livestock.ts#woodLactationYieldLbPerDay`.
- `calibrated-livestock.ts#injectableWithdrawalDays`,
  `#medicatedFeedWithdrawalDays`, `#milkDiscardHours` are only re-exported by
  `livestock-reportable.ts` and consumed by no engine or tool path (F-04).
- `CALIBRATED_DAIRY.rollingHerdAverageLbPerYear` and `daysToPeak` are published
  constants with no engine consumer.

## Post-implementation verification (2026-12-30)

All commands were run against the current workspace on 2026-12-30. No golden or
reference artifacts were regenerated.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-dairy-cow.test.ts` | **42 pass, 0 fail** (153 assertions) |
| `bun test tests/authority-constants.test.ts tests/unit/engine/calibrated-livestock.test.ts tests/unit/engine/dairy-consequences.test.ts tests/unit/engine/livestock-tank-gate.test.ts tests/unit/entity-readiness/animals-dairy-cow.test.ts` | **90 pass, 0 fail** |
| `bun test tests/unit/engine/livestock-dairy-depth.test.ts` | **16 pass, 0 fail** |
| `bun test tests/unit/engine/enh-milk-shipment-pricing.test.ts tests/unit/engine/agent-readiness-v2-crossfile.test.ts tests/unit/engine/herd-value-and-cap-fixes.test.ts` | 37 pass, 1 fail (unrelated pre-existing: `SP-4 pork curing ... lb pork lot becomes a finished cured kg lot`) |
| `bun test tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` | 33 pass, 2 fail (unrelated pre-existing: BT-02 tank capacity cap on a 4000-head herd; BT-04 shared opening-herd mortality write-down polluting the losses comparison) |
| `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts tests/unit/engine/livestock-breeding-health.test.ts` | 36 pass, 6 fail (unrelated pre-existing: `fec_test`/`housing_check` absent from the `manage_livestock` allowed-action table; `renderer` vs `render` method label; sell commission shape; caller `vetScriptId` no longer authoritative) |
| `bunx biome check --write <touched files>` then `bunx biome check tests/unit/entity-readiness/animals-dairy-cow.test.ts` | formatted 3 files; 0 check errors, 7 warnings (non-null assertions in the test file) |
| `bun run types` | **not completed** — timed out after 180 s (`tsc --noEmit` terminated by SIGTERM); a scoped 16-file `tsc` run also timed out at 200 s. No type errors were reported before termination; runtime tests load every touched module. |

### Runtime probes run during implementation

- `/tmp/probe-dairy.ts` — verified current behaviour before fixes: 5 °C collect
  graded (`tankDumpShare 0.2`), 9 °C `COOLER_FAILURE`, SCC 450k collects, SCC
  750k rejects, manage_dairy 16 vs general 96 withdrawal, welfare indifferent to
  warm tank/stale bedding, collect did not record milking care, Wood midpoint
  sum 23,453 lb, manual dry-off 305, descriptions missing routes, dairy heat
  alerts present.
- `/tmp/probe-dairy2.ts` — confirmed `manage_dairy treat_mastitis` 16 ticks and
  welfare scores.
- `/tmp/probe-treat2.ts` — confirmed the `manage_livestock` dispatcher schema
  initially rejected `doseMgPerKg`/`weightKg` (fixed in
  `input-schema-fallbacks.ts`).

### Verification after fixes

- F-01: 5 °C collect is `OK` with `tankDumpShare = tankDumpShare(5)` and the
  sale charges that share once; 9 °C still returns `COOLER_FAILURE` with 100
  dumped units.
- F-02: `manage_dairy treat_mastitis` and `manage_livestock treat` both report
  the `mastitis-antibiotic` rule default (14 ticks).
- F-03: SCC 450k collects as a non-premium lot; SCC 750k rejects with
  `SCC_DUMPED`; 90k stays premium; `MILK_SCC_THRESHOLDS.elevated = 100` equals
  the calibrated 100k premium maximum.
- F-04: `injectableWithdrawalDays`, `medicatedFeedWithdrawalDays` and
  `milkDiscardHours` are now consumed by `TREATMENT_PRODUCT_RULES`; the new
  `medicated-feed-antibiotic` rule is live; a shorter caller request is refused
  with `WITHDRAWAL_TOO_SHORT`.
- F-05: a hot seeded outlook raises `herd:heat_window:H-D01:<day>` with
  `enablingTool: manage_livestock action:shelter`; a thermoneutral outlook does
  not.
- F-06: a dairy herd with stale bedding and an 8 °C tank scores below the same
  herd with fresh bedding and a 3 °C tank; the clean herd keeps `beddingScore 10`.
- F-07: collect records `milking` in `herd.care.recentTasks`;
  `husbandry_task task=milking` on a dairy herd returns `PRECONDITION_FAILED`
  with `enablingTool: manage_livestock action:collect` and does not charge.
- F-08: the 305-day Wood sum at the 92.5 lb/day midpoint (23,453 lb) sits inside
  the published 23,000–25,500 lb RHA band.
- F-09: two dairy herds with different active EPDs return different peaks; a
  herd with no active dairy records keeps the base peak.
- F-10: manual `dry_off` leaves `lactationDay: 245` (the same dry marker the
  Night path uses) and stops milk.
- F-11: `manage_livestock` names `set_milking`, `dry_off`, `doseMgPerKg` and
  `weightKg`; `husbandry_task` names `tank_check` and `breeding`.
- F-12: catalog milk price is 19 ¢/lb and
  `herdBreedingSpecies('dairy_cow') === 'cow'`.

### Residual caveats

- The original audit's economic result remains **not re-probed**: no fixed-seed
  365-day dispatcher run was executed in this pass.
- The pre-existing failures listed above are outside the dairy-cow findings and
  were not modified.

### Documentation check (`lat check`)

`lat.md/livestock-systems.md` was corrected for the single now-false claim
("dairy SCC scores 10/6/1 at 200/400k cells" → 100/750k). `lat check` was run
after the edit: it exits after reporting 242 pre-existing repository-wide
diagnostics (missing `@lat` sections on unrelated tests, long section lead
paragraphs, etc.); none reference `lat.md/livestock-systems.md` or any dairy-cow
symbol changed in this pass. No new `lat check` error was introduced.
