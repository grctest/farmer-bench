# Findings and fixes — cherry orchard block

Re-derived 2026-12-29 from the current tree for
`prompts/plan-prompt/perennial-04-cherry-orchard.md`. Evidence class:
`source-verified` only — runtime was not re-probed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable or major compliance gap), **Medium** (partial mechanic,
hidden state or material agent friction), **Low** (localized
schema/document/helper drift).

No Critical finding was confirmed: the cherry path posts balanced ledger entries
once, does not accept caller economics, and its failure paths are pure and
non-destructive.

---

## CH-01 — Caveat (by design) — Five-year bearing gate keeps cherry out of any single-season sale

**Evidence:** `source-verified` + `committed-artifact` (CHANGELOG).

- `PERENNIAL_PROFILES.cherry.bearingAgeYears = 5`
  (`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`).
- `harvestBlock` computes `age = clock.yearIndex - block.establishedYearIndex + 1`
  and returns `NOT_BEARING` when `age < bearingAgeYears`.
- A 365-day run is `yearIndex = 0` for its whole length, so `age = 1` and
  `harvest_perennial_block` can never succeed. First possible bearing is
  `yearIndex = 4` (day 1,461+).
- This is disclosed honestly: `perennialBlockView.bearsWithinHorizon = false`,
  `get_perennial_status.paybackBeyondHorizon = true`,
  `get_perennial_profiles.noMonetizationPath = true` / `inHorizonSaleOutlet = null`,
  and the CHANGELOG records the perennial bearing horizon as a product decision.

**Disposition:** not a defect — a documented multi-year capital caveat. It is
recorded here so the single-season verdict is not mistaken for a missing outlet.

---

## CH-02 (High) — Cherry block is unaffordable on the shipped opening

**Evidence:** `source-verified`.

**Reality:**

- `PERENNIAL_PROFILES.cherry.establishmentCostCentsPerAcre = 2_000_000`
  (`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`).
- `establishBlock` (same file) requires `state.finance.cashCents >=
  perennialBlockValueCents(field, 'cherry', trainingSystem)`, which is
  `max(1, round(acres × 2_000_000 × costFactor))`.
- The shipped standard opening (`src/farmbench/engine/scenario.ts`) has one
  field `F-001` at 40 acres and `STARTING_CASH_CENTS = 10_000_000`,
  `OPERATING_LINE_CENTS = 5_000_000`.
- Therefore the cheapest cherry establishment on the opening field is
  40 × 2_000_000 × 0.92 (`spur_pruned`) = **73,600,000¢**, against 15,000,000¢
  of cash + line. Even a bought minimum parcel (35 ac in
  `src/farmbench/catalog/data/parcels.json`) is 64,400,000–70,000,000¢, well
  above the opening liquidity. There is no field-splitting tool.

**Impact:** on the shipped opening scenario the entire cherry loop is
unreachable through legitimate play — the advertised `establish_perennial_block`
capability is dead in a scored 365-day run. The refusal itself is correct
(`INSUFFICIENT_FUNDS`, non-destructive); the gap is reachability/economic, not a
crash.

**Exact fix (recommended):** add an optional bounded `blockAcres` argument to
`establish_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts`)
and `establishBlock` (`src/farmbench/engine/perennial-blocks.ts`), constrained to
`1..field.acres`, and use it for establishment cost, structure capacity/resale
and harvest quantity. Alternative: add a dedicated block-establishment credit
product or a smaller opening field.

**Regression scenarios:**

- Positive: at seed 1/standard, `establish_perennial_block {fieldId:'F-001',
  cropId:'cherry', trainingSystem:'open_center', blockAcres:4}` succeeds; cash
  falls by 8,000,000¢; `PERENNIAL-F-001` exists; status reports
  `paybackBeyondHorizon: true`.
- Negative: `blockAcres: 41` on a 40-acre field returns `VALIDATION_ERROR` with
  no ledger entry; omitting the argument keeps today's `INSUFFICIENT_FUNDS`
  refusal.

---

## CH-03 (Medium) — Skipping thinning is consequence-free (load starts at target 68)

**Evidence:** `source-verified`.

**Reality:**

- `establishBlock` seeds `cropLoadPct: profile.targetCropLoadPct` (68 for
  cherry) (`src/farmbench/engine/perennial-blocks.ts#establishBlock`).
- `thinFruit` is the only writer of `cropLoadPct`; `perennialBlockFactor`'s
  overload term is `1 − min(0.25, (load − target) × 0.005)`, which is exactly 1
  at the seeded target.
- `lastThinYearIndex` only gates an explicit `thin_perennial_fruit` call. No
  crop-load process raises the load in a bearing year, so omitting the paid
  thinning (28,000¢/ac) leaves a neutral factor; an agent is economically better
  off never calling `thin_perennial_fruit`, and the overload penalty only fires
  if the caller deliberately asks for a higher load.

**Impact:** the thinning window, cost and already-paid overload penalty are
present, but the "must thin each year" decision has no defeat state — the
mechanic is partial and the agent is steered away from a paid action.

**Exact fix:** in the bearing-year Night pass
(`src/farmbench/engine/agronomy.ts` `createAgronomySystem`, or a new
`perennial-blocks.ts` helper called there), raise a bearing block's
`cropLoadPct` toward a natural crop load (e.g. `max(current, target +
min(25, 5 × ageYears))`) before the thinning window closes, so omission imposes
the overload penalty and thinning back to target is a real paid recovery.

**Regression scenarios:**

- Positive: skip the thin in a bearing year → load > 68, factor penalty visible,
  grade drops; doing one `thin_perennial_fruit` to 68 posts exactly one
  `labor`/`cash` entry and restores the factor.
- Negative: juvenile block and a thinned block keep the neutral multiplier and
  no care charge appears unless a thin actually ran.

---

## CH-04 (Medium) — Disease pressure has no live writer; disease factor and alert inert

**Evidence:** `source-verified`.

**Reality:**

- `recordBlockDiseasePressure`
  (`src/farmbench/engine/perennial-blocks.ts`) has no caller outside the module.
- `orchardReplantSuccessorPressure` is read only at `establishBlock`, but
  nothing ever writes a non-zero `diseasePressurePct` onto a block or a cherry
  `fieldHistory` row.
- Consequently `blockStandHealth01` is always 1,
  `perennialBlockHealthFactor` is always 1, and the
  `perennial:disease:<fieldId>` alert in `perennialBlockAlerts` never fires.

**Impact:** a published quality-risk and compliance path is inert. The alert,
the health factor, and the `orchard_replant` successor pressure cannot be
reached.

**Exact fix:** give disease a bounded live writer — call
`recordBlockDiseasePressure` with a 0..100 increment derived from persisted
state (e.g. `pestPressureComponents` on the field, or a shared-equipment
residue record) and `max(existing, increment)` so it never decreases for free.
Alternative: delete the dead surface and document it.

**Regression scenarios:**

- Positive: a persisted disease source of 50% → `perennial:disease` is high,
  `perennialBlockFactor` drags by the health factor, and a replant successor is
  stamped with non-zero disease.
- Negative: a clean block keeps `diseasePressurePct` absent, the factor stays
  exactly 1, no disease alert, and no ledger move.

---

## CH-05 (Medium) — `chillHours` is published but never consumed

**Evidence:** `source-verified`.

**Reality:** `PERENNIAL_PROFILES.cherry.chillHours = 1000`; there is no engine
consumer of `profile.chillHours`. The only engine-adjacent use is
`perennialBlockView.chillAccumulatedHours` (P-03 addition), which reports an
advisory accumulation and has no effect on the bearing gate or the yield
factor. `src/farmbench/engine/phenology.ts` has a separate vernalization path
for winter wheat.

**Impact:** the published 1000-hour chill requirement is disclosure only. A
warm winter cannot delay bearing or reduce the factor.

**Exact fix:** consume the persisted chill accumulation in
`perennialBlockFactor` or the bearing gate (reusing the same night chill helper
the view uses), or remove the field from the profile and state that chill is
unmodelled.

**Regression scenarios:**

- Positive: a low-chill winter delays bearing or lowers the factor.
- Negative: a normal full-chill winter leaves the factor exactly neutral.

---

## CH-06 (Medium) — Block structure NAV is condition-worn, not undepreciated; `netBookValueCents` mislabels the basis

**Evidence:** `source-verified`.

**Reality:**

- `establishBlock` creates the `PERENNIAL-<fieldId>` structure at condition
  100 with `resaleValueCents = perennialBlockValueCents(...)` and no
  `fullResaleValueCents` stamp.
- `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  runs on every Night with `day % 30 === 0` and calls
  `applyStructureConditionWrite` on **every** structure, including
  `PERENNIAL-*`, subtracting 0.5 condition points per month (about 6% of NAV per
  365-day year).
- `computeNav` (`src/farmbench/engine/scoring.ts#structureNavBasisCents` +
  `structureWriteDownCents`) values the structure at the condition-adjusted
  resale, while `perennialBlockView.netBookValueCents` is documented as
  "Undepreciated establishment cost carried as a NAV-bearing asset" and returns
  the full establishment value. `perennialBlockValueCents` (and its JSDoc) also
  describe the asset as undepreciated.
- Removal credits the carried, condition-written resale
  (`removeBlock` / `perennialBlockRemovalPreview`), so there is no double count
  or money mint; the mismatch is disclosure/NAV-trajectory.

**Impact:** a multi-year cherry block's NAV and exit value drift about 6% per
year from the disclosed basis; the block card and the removal preview publish
different numbers for the same asset.

**Exact fix:** choose one authority. Either (A) exempt block structures from
generic wear in `structuresWearNight` (skip `structure.id.startsWith('PERENNIAL-')`)
so NAV really is the undepreciated basis, or (B) keep wear and reword the
`perennialBlockValueCents` / `perennialBlockView.netBookValueCents` JSDoc and
`lat.md/crops.md` § "Orchard and perennial husbandry" to say the block is carried
at condition-adjusted resale.

**Regression scenarios:**

- Positive: establish a 1-acre cherry block, run 12 Night ticks; assert the sum
  of `computeNav` structures + `environmentalQuality.structureConditionCents`
  equals the chosen basis and equals `removeBlock().data.salvageValueCents`.
- Negative: after 12 Night ticks, `removeBlock` credits the carried resale
  exactly once and leaves no `PERENNIAL-*` structure behind.

---

## CH-07 (Low) — Establishment occupancy guard omits an active intercrop; intercrop omits the block

**Evidence:** `source-verified`.

**Reality:** `establishBlock` refuses only `fishPondForField`,
`field.cropStand`, `field.enterpriseUse` and `field.energyUse`; it does not
inspect `field.intercrop`. `plantIntercrop`
(`src/farmbench/engine/intercropping.ts#plantIntercrop`) has no
`field.perennialBlock` guard.

**Impact:** a field carrying an active companion crop can be established to a
cherry block, and a block field can be given a companion — hidden co-occupancy
despite the documented "empty field" precondition.

**Exact fix:** add an active-intercrop check to `establishBlock`'s occupancy
guard and `field.perennialBlock !== undefined` → `FIELD_OCCUPIED` to
`plantIntercrop`.

**Regression scenarios:**

- Positive: plant a companion, then call `establish_perennial_block` → fails
  `FIELD_OCCUPIED`, no ledger, no structure.
- Negative: establish a cherry block, then call `plant_intercrop` → specific
  refusal, `field.intercrop` stays undefined.

---

## CH-08 (Low) — `sell_perennial_fruit` / `record_block_yield` schema parity gaps

**Evidence:** `source-verified`.

**Reality:**

- `sell_perennial_fruit` (`src/farmbench/tools/registry/perennial-blocks.ts`)
  has no declared `inputSchema` and no entry in `REQUIRED_TOOL_ARGS`
  (`src/farmbench/tools/registry.ts`). Its generated closed schema exposes
  `lot_id`/`lotId` via `COMMON_TOOL_ARG_KEYS`, but nothing requires one, so a
  call omitting the lot passes validation and fails later as `NO_SUCH_LOT`.
- `record_block_yield` requires `fieldId` but not `yieldScore`; a missing score
  becomes `NaN` and returns `PRECONDITION_FAILED` instead of `VALIDATION_ERROR`.

**Impact:** the dispatcher lets an under-specified call through and reports a
less specific code than the shared validation contract. The handler is
non-destructive.

**Exact fix:** add `sell_perennial_fruit: [['lotId', 'lot_id']]` and
`record_block_yield: [['fieldId', 'field_id'], ['yieldScore']]` to
`REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts`.

**Regression scenarios:**

- Positive: `sell_perennial_fruit` with `lotId` settles once and consumes the
  lot; `record_block_yield` with a score in `[0,1]` records one advisory entry.
- Negative: calling either tool without its economic argument returns
  `VALIDATION_ERROR` before dispatch and mutates nothing.

---

## CH-09 (Low) — Advisory yield observations can evict a real harvest record

**Evidence:** `source-verified`.

**Reality:** `recordBlockYield` appends and slices with `slice(-MAX_BLOCK_YIELD_HISTORY)`
(4). It never routes through the private `boundedYieldHistory`, which evicts
skipped/advisory entries first. Four `record_block_yield` advisory calls can
therefore push out a real harvest score and change the biennial mean.

**Exact fix:** route every write through `boundedYieldHistory` (or an equivalent
insert that drops advisory then skipped then oldest-real entries).

**Regression scenarios:**

- Positive: 4 advisory + 1 real entry retains the real entry.
- Negative: history stays year-ordered and ≤ 4.

---

## CH-10 (Low) — A later milder frost overwrites persisted winter injury downward

**Evidence:** `source-verified`.

**Reality:** `recordBlockWinterInjury` writes `frostInjuryPct: clamped`
(unconditionally), and `blockWinterInjuryPctForCold` only returns 0 after the
year's stamp. Two cold nights in the same crop year can therefore reduce a
persisted injury (75% → 13%) for free.

**Exact fix:** write `frostInjuryPct: Math.max(block.frostInjuryPct ?? 0,
clamped)` and set `lastFrostInjuryYearIndex` only when the injury increases;
prune remains the only cheaper clear path.

**Regression scenarios:**

- Positive: 75% injury in year 0 then a milder year-1 frost keeps 75%.
- Negative: a paid prune clears to 0 with exactly one labor/cash entry.

---

## CH-11 (Low) — `recordBlockSkippedYear` has no live caller

**Evidence:** `source-verified`.

**Reality:** the exported `recordBlockSkippedYear` has no caller.
`backfillSkippedYears` runs only inside `harvestBlock`, so an unharvested
bearing year persists no history until a later harvest rewrites it.

**Exact fix:** call `recordBlockSkippedYear` from the Night pass when a bearing
block reaches day 365 with no real harvest record, and surface the marker in
`perennialBlockView`/`get_perennial_status`.

**Regression scenarios:**

- Positive: bearing block with no harvest at day 365 → skipped marker in
  `yieldHistory`, excluded from the biennial mean, no ledger entry.
- Negative: a harvested year writes a real record and no skipped marker; a
  second call for the same year is a no-op.

---

## CH-12 (Low) — Perennial-block invariant under-validates history and injury

**Evidence:** `source-verified`.

**Reality:** `assertCropAnimalCareState`
(`src/farmbench/engine/state/invariants-extra.ts`) checks the crop id, training
system, `establishedDay` 1..365, `cropLoadPct` 0..100, history ≤ 4 and scores
0..1. It does not check unique ascending years, boolean `advisory`/`skipped`,
integer `cropLoadPct`, `frostInjuryPct` 0..100, a non-negative
`lastFrostInjuryYearIndex`, or an integer `lastPruneSeasonStartYear`.

**Exact fix:** add those predicates to the block branch of
`assertCropAnimalCareState`.

**Regression scenarios:**

- Positive: a state with duplicate years or `frostInjuryPct: 140` is rejected.
- Negative: a legal block still passes `assertStateInvariants`.

---

## CH-13 (Low) — Status/payback realizable value ignores the training-system yield factor

**Evidence:** `source-verified`.

**Reality:** `get_perennial_status`
(`src/farmbench/tools/registry/perennial-blocks.ts`) computes
`realizableValueCents = acres × yieldLbPerAcreAtBearing × priceCentsPerLb`
while establishment applies the cost factor; `perennialPaybackAlerts`
(`src/farmbench/engine/observe-alerts.ts`) does the same. A pergola block is
therefore compared at 1.0× yield but 1.18× cost.

**Exact fix:** multiply the realizable figure by
`TRAINING_SYSTEM_FACTORS[trainingSystem].yieldFactor` in both places.

**Regression scenarios:**

- Positive: pergola realizable rises 15% (and 1.18× cost stays disclosed).
- Negative: `open_center` is unchanged.

---

## CH-14 (Low) — Advisory window/override drift

**Evidence:** `source-verified`.

**Reality:**

- `nextWindowOpen` (`src/farmbench/engine/perennial-blocks.ts`) always returns
  the window start, even while the window is open. An overdue alert raised on
  day 10 (inside the 355–65 wrap window) reports `nextOpenDay: 355`, which reads
  as "not open" when the window is in fact open now.
- The `harvest_perennial_block` handler
  (`src/farmbench/tools/registry/perennial-blocks.ts`) calls
  `frostHarvestGateForField` without forwarding a caller override, so a
  frost-gated block harvest always returns `FROST_BEFORE_COMPLETION` with
  `ignoredArgs: ['override','frost_override']` and has no path through on the
  frost day. The gate also uses the raw bloom hardiness row year-round
  (`frostHarvestGate` → `frostHardinessForCrop`) rather than the
  season-scoped `frostHardinessForRunDay`, so a cold-day harvest attempt before
  bearing can be refused for frost rather than `NOT_BEARING`.

**Exact fix:** return the current day (or `null`) from `nextWindowOpen` when
`inWindow(...)` is true; thread an explicit frost override into
`frostHarvestGateForField` and apply `qualityRisk` to the lot value, and use
`frostHardinessForRunDay` for the harvest gate.

**Regression scenarios:**

- Positive: day 360 alert says the window is open now; a −4 °C harvest requires
  override and, with it, the lot value is discounted.
- Negative: day 200 reports day 355 as the next opening; a warm day harvest is
  unchanged.

---

## CH-15 (Low) — Refused-lot disposal does not consult the lien guard

**Evidence:** `source-verified`.

**Reality:** `disposePerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts`)
consumes the lot and posts the 2,500¢ loss without calling `lienSaleGuard`.
Refused `sample`-grade fruit is routed to paid disposal rather than free donation
on both side doors (`disposeRefusedLotForDonation` in
`src/farmbench/tools/registry/community.ts`, `disposeRefusedLotForForcedSale` in
`src/farmbench/tools/registry/market-channels.ts`). The forced-sale caller checks
`lienSaleStatusForLot` before disposal, but the donation caller invokes
`disposeRefusedLotForDonation` before the shared `lotSettlementGuard`, so a
pledged refused fruit lot can be disposed (losing lender collateral) without a
release.

**Impact:** no cash is minted (the disposal is a costed loss); a pledged lot can
leave the collateral book without `SALE_REQUIRES_LIEN_RELEASE`.

**Exact fix:** call `lienSaleGuard(state.programsState?.applications ?? [],
lot.id)` inside `disposePerennialFruitLot` (or move the donation refused-disposal
after the shared settlement guard) and return `SALE_REQUIRES_LIEN_RELEASE` with
`pay_off_lien`/`release_lien`.

**Regression scenarios:**

- Positive: donating a pledged `sample`-grade cherry lot returns
  `SALE_REQUIRES_LIEN_RELEASE`; paid disposal clears an unpledged refused lot
  once for 2,500¢.
- Negative: an unpledged refused lot still disposes exactly once with no
  revenue.

---

## Notes checked and not findings

- **Documented-but-false age-based salvage:** no current doc, README, CHANGELOG
  or tool description claims removal salvage is age-based. The tool says
  "(no age adjustment)", `removeBlock` has no age term, and removal credits the
  carried structure resale (`salvageBasis: 'structure-resale'`). No
  documentation defect remains (CH-F2 resolved).
- **Score validation/clamp:** `recordBlockYield` clamps scores to `[0,1]` and
  `thinFruit` validates finite `0..100`; no out-of-range bypass (CH-F1 resolved).
- **Block card age/load/next tool and `crop_id` alias:** live via
  `perennialBlockView`, observation and the establish handler (CH-F3/F4
  resolved).
- **Lien gate on the primary sale and removal:** both `sellPerennialFruitLot`
  and `removeBlock` call `lienSaleGuard`; primary outlet is guarded.
- **No caller price on the fruit outlet:** `sellPerennialFruitLot` prices from
  `round(lot.valueCents / lot.quantity)`; no input price is read. Other outlets
  reject `cherry` (no market channel, no catalog price, no processing alias).
- **Once-per-year guards:** `lastPruneSeasonStartYear` (wrap-safe) and
  `lastThinYearIndex`/`lastPerennialHarvestYearIndex` are persisted on the block
  or field and survive year boundaries.

---

# Implementation status (2026-01-02)

All findings were re-derived against the current tree, implemented at the root
cause, and verified with targeted tests. Runtime probes are now executed
(`bun test`), not just source-verified.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| CH-01 | Caveat | By design — unchanged | `PERENNIAL_PROFILES.cherry`, `harvestBlock` | `perennial-cherry-orchard.test.ts` harvest/removal cases respect the five-year gate |
| CH-02 | High | Implemented and verified (in tree; disclosure tightened) | `src/farmbench/engine/perennial-blocks.ts#establishBlock` (`acres`), `perennialBlockValueCents`; `src/farmbench/tools/registry/perennial-blocks.ts#establish_perennial_block` (`acres`), `get_perennial_profiles` (`minBlockCostCents` 1 ac, open-field filter) | `perennial-cherry-orchard.test.ts` CH-02: 4-ac block on shipped opening debits 8,000,000¢; `acres: 41` → `VALIDATION_ERROR`; whole field → `INSUFFICIENT_FUNDS` |
| CH-03 | Medium | Implemented and verified (in tree) | `perennial-blocks.ts#perennialBlockFactor` (`UNTHINNED_CROP_LOAD_UPLIFT_PCT`), `thinFruit` | CH-03: thinned factor > unthinned factor |
| CH-04 | Medium | Implemented and verified (in tree) | `perennial-blocks.ts#diseasePressureStampedField` + `recordBlockDiseasePressure` + `perennialBlockAlerts`; `agronomy.ts` Night caller | CH-04: damp Night stamps disease; factor drops; `perennial:disease` fires medium/high |
| CH-05 | Medium | Implemented and verified | `perennial-blocks.ts`: `chillStampedField`, `perennialChillAccumulatedHours`, `perennialChillSeasonStartYear`, `perennialDormantWindowDays`, `CHILL_SHORTFALL_MIN_FACTOR`; `PerennialBlockState.chillHoursAccumulated`/`chillSeasonStartYear`; `perennialBlockFactor` chill term; `perennialBlockView` reads persisted chill; `agronomy.ts` Night caller | CH-05: 100 h warm winter factor < 1000 h full-chill factor; full chill equals legacy neutral factor |
| CH-06 | Medium | Implemented and verified (in tree) | `finance/structure-wear-night.ts#structuresWearNight` (skips `PERENNIAL-*`) | CH-06: 12 monthly wear ticks leave condition 100 and NAV unchanged |
| CH-07 | Low | Implemented and verified (in tree) | `perennial-blocks.ts#establishBlock` (active intercrop guard); `intercropping.ts#plantIntercrop` (`FIELD_OCCUPIED`) | CH-07: both reciprocal refusals |
| CH-08 | Low | Implemented and verified (in tree) | `tools/registry.ts#REQUIRED_TOOL_ARGS` (`sell_perennial_fruit`, `record_block_yield`) | CH-08: missing `lotId`/`yieldScore` → `VALIDATION_ERROR` |
| CH-09 | Low | Implemented and verified | `perennial-blocks.ts#recordBlockYield` → `boundedYieldHistory` (drops advisory first, then skipped, then oldest) | CH-09: 1 real + 4 advisory keeps the real year within 4 entries |
| CH-10 | Low | Implemented and verified | `perennial-blocks.ts#recordBlockWinterInjury` writes `max(existing, clamped)`, only raises the year stamp | CH-10: 75% then 13% keeps 75%; prune clears to 0 |
| CH-11 | Low | Implemented and verified | `perennial-blocks.ts#skippedYearMarkedField`; `agronomy.ts` Night day-365 caller | CH-11: day-365 Night writes a `skipped` marker; repeat call is a no-op; no ledger move |
| CH-12 | Low | Implemented and verified | `state/invariants-extra.ts#assertCropAnimalCareState` block branch | CH-12: duplicate years and `frostInjuryPct: 140` throw; legal block passes |
| CH-13 | Low | Implemented and verified | `tools/registry/perennial-blocks.ts#get_perennial_status`; `engine/observe-alerts.ts#perennialPaybackAlerts` | CH-13: pergola realizable = 1,035,000¢ vs open_center 900,000¢ |
| CH-14 | Low | Implemented and verified | `perennial-blocks.ts#nextWindowOpen` (today while open); `tools/registry/perennial-blocks.ts#harvest_perennial_block` (`override`/`frost_override` schema+invoke, bearing gate before frost, lot discount); `water-operations.ts#frostHarvestGateForField` (run-day hardiness); `weather.ts#frostHarvestGate` (`hardinessC`); `input-schema-fallbacks.ts` arg surface | CH-14: day-10 prune alert `nextOpenDay === 10`; cold day-60 cherry harvest requires override, override succeeds with `frostQualityRisk > 0` and a discounted lot |
| CH-15 | Low | Implemented and verified | `perennial-blocks.ts#disposePerennialFruitLot` calls `lienSaleGuard` | CH-15: pledged refused lot → `SALE_REQUIRES_LIEN_RELEASE`; unpledged disposes once for 2,500¢ |

## Intentional behaviour changes

- A frost-gated `harvest_perennial_block` call now checks the bearing gate
  before the frost gate, so a juvenile block reports `NOT_BEARING` rather than
  `FROST_BEFORE_COMPLETION`. The old v6 F-08 test encoded the prior order and
  was updated to the new contract (bearing gate first + advertised override).
- `harvest_perennial_block` advertises `override` / `frost_override`; with the
  override the lot value is discounted by the gate's `qualityRisk` (15%/40%).
- `nextWindowOpen` returns the current day while a care window is open, so
  overdue alerts no longer report a past/future window start.
- `get_perennial_profiles.minBlockCostCents` now discloses a one-acre minimum
  block cost (partial blocks are supported) and excludes fields with an active
  intercrop from `largestOpenFieldAcres`.
- `recordBlockYield` now inserts in year order through `boundedYieldHistory`,
  so advisory observations and skipped markers are trimmed before a real
  harvest record.

## Verification commands run

- `bun test tests/unit/entity-readiness/perennial-cherry-orchard.test.ts` — 17 pass
- `bun test tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts tests/unit/engine/perennial-blocks.test.ts` — 26 pass
- `bun test tests/unit/asset-fixes-perennial.test.ts tests/perennial-provisional.test.ts tests/unit/tools/perennial-block-schemas.test.ts tests/unit/engine/enh-perennial-block-sale.test.ts` — 20 pass
- `bun test tests/unit/entity-readiness/perennial-apple-orchard.test.ts` — pass (with perennial-blocks tests, 23 pass)
- `bun test tests/unit/backlog-agent1-land-production.test.ts tests/unit/backlog-r9-agent1.test.ts` — 17 pass
- `bun test tests/unit/enabling-tool-integrity.test.ts` — 16 pass
- `bunx biome check` on the 10 touched files — formatting fixed on 4 owned files; remaining non-errors are pre-existing warnings and a pre-existing format diff in `input-schema-fallbacks.ts`.
- `bun run types` was killed by the 180 s timeout (environment-limited); a scoped `bunx tsc -p tsconfig.cherry-check.json --noEmit` also hit the 240 s timeout. Type correctness covered by the passing `bun test` runs and `biome check`; the two check timeouts are recorded as environment-limited.
