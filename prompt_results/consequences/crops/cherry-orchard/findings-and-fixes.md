# Findings and fixes — cherry orchard

Severity per the shared consequence contract (`prompts/consequences/README.md:122`):
**Critical** = state corruption, harness crash, money mint, core-loop blocker; **High** = major
missing consequence, exploitable bypass, material compliance or valuation failure; **Medium** =
partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper
drift.

All findings are source-derived (source-verified) unless marked otherwise. Runtime was **not
re-probed**; no probe was authorized.

## Resolved since prior audit

Prior reports in this folder are historical leads only. Their line numbers no longer match current
source, so each is remapped here.

| Old finding | Disposition | Current evidence |
|---|---|---|
| F1 (High) — no monetization inside 365 or 730 days | **Still open** (by design, now also priced as unaffordable) | `PERENNIAL_PROFILES.cherry.bearingAgeYears = 5` (`src/farmbench/engine/perennial-blocks.ts:169`); `NOT_BEARING` gate (`:980-987`); `noMonetizationPath` (`src/farmbench/tools/registry/perennial-blocks.ts:589`); `paybackBeyondHorizon` (`:669-690`). No implementing symbol resolved it; see C1. |
| F2 (High) — disease spread only via replant succession | **Still open, and unreachable end-to-end** | `recordBlockDiseasePressure` (`perennial-blocks.ts:790-812`) has no caller; `orchardReplantSuccessorPressure` (`:819-846`) is read only at `establishBlock:442-445`. No implementing symbol resolved it; see C2. |
| F3 (Medium) — `chillHours` published but never consumed | **Still open** | `PERENNIAL_PROFILES.cherry.chillHours = 1000` (`perennial-blocks.ts:164`); the only other references are web-client plan fixtures, not engine consumers. See C7. |
| F4 (Medium) — fruit lots have no cold chain or holding loss | **Still open** | `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:308-312`); book-value settlement (`:1194`); `hold_produce` refuses cherry because no produce holding profile exists (`src/farmbench/tools/registry/storage.ts:3143-3150`). See C8. |

No prior finding is resolved.

---

## C1 (High) — A cherry block cannot be established with shipped opening capital

- **Where:** `PERENNIAL_PROFILES.cherry.establishmentCostCentsPerAcre` (`src/farmbench/engine/perennial-blocks.ts:172`);
  cash gate `establishBlock` (`:435-438`); `STARTING_CASH_CENTS = 10_000_000` and
  `OPERATING_LINE_CENTS = 5_000_000` (`src/farmbench/engine/scenario.ts:82-83`); smallest parcel 35 ac
  (`src/farmbench/catalog/data/parcels.json`).
- **Caller chain:** `establish_perennial_block` handler (`src/farmbench/tools/registry/perennial-blocks.ts:201-236`)
  → `establishBlock` → `perennialBlockValueCents` (`perennial-blocks.ts:279-292`) → `INSUFFICIENT_FUNDS`.
- **Persisted before/after:** opening field `F-001` 40 ac, cash 10,000,000¢, no block, no
  `PERENNIAL-F-001` structure → unchanged on refusal. A success would write
  `perennialBlock`, append the structure and post `equipment`/`cash`.
- **Ledger/NAV effect:** refusal posts nothing and moves no NAV. Establishment itself is NAV-neutral
  in the holding basis (cash −cost, structures +resale).
- **Evidence class:** source-verified.
- **Why:** 40 ac × 2,000,000 = 80,000,000¢ (spur_pruned 73,600,000¢); cash + operating line = 15,000,000¢;
  the borrowing base is 60% of eligible collateral (`src/farmbench/engine/lender.ts:313-341`). Even
  advancing 60% against the whole opening NAV (35,110,638¢, committed-artifact
  `docs/reference/scripted-year-baseline.json`) yields ~21,066,383¢, so the maximum conceivable
  liquidity is ~46,000,000¢ — still below the 70,000,000¢ minimum for a 35-ac block. Minimum
  field/parcel size 35 ac ⇒ 70,000,000¢.
- **Exact fix (recommended):** add an optional `blockAcres` argument to `establish_perennial_block`
  and `establishBlock`, bounded `1..field.acres`, and use it for establishment cost, structure
  capacity/resale and harvest quantity. A ≤7.5 ac cherry block is then affordable at the opening.
  Alternative: add a dedicated establishment credit product whose borrowing base includes the block.
- **Positive regression:** at seed 1/standard, `establish_perennial_block {fieldId:'F-001',
  cropId:'cherry', trainingSystem:'open_center', blockAcres:5}` succeeds; cash falls by 10,000,000¢;
  `PERENNIAL-F-001` exists; `get_perennial_status` reports `paybackBeyondHorizon: true`.
- **Negative regression:** `blockAcres: 41` on a 40-ac field is rejected (`VALIDATION_ERROR`); with
  no argument the current `INSUFFICIENT_FUNDS` refusal is unchanged.

## C2 (High) — Disease pressure has no live nonzero writer, so the whole disease consequence is inert

- **Where:** `recordBlockDiseasePressure` (`src/farmbench/engine/perennial-blocks.ts:790-812`, no
  caller); `orchardReplantSuccessorPressure` (`:819-846`, read only at `:442-445`);
  `perennialBlockHealthFactor` (`src/farmbench/engine/crop-quality.ts:2591-2597`);
  `ROTATION_PATHOGEN_HOST_GROUPS.cherry = 'orchard_replant'` (`crop-quality.ts:1674`).
- **Caller chain:** removal writes `fieldHistory.diseasePressurePct` (`perennial-blocks.ts:1402-1410`)
  → next `establishBlock` → factor. But no call site writes a nonzero disease onto a block or a
  cherry history row, so the chain is never seeded.
- **Persisted before/after:** `diseasePressurePct` absent/0 forever → `blockStandHealth01 = 1` →
  `perennialBlockHealthFactor = 1` → `perennial:disease:<fieldId>` never emitted.
- **Ledger/NAV effect:** none, because the path never runs; a successor's establishment cost is
  unchanged and no postings occur.
- **Evidence class:** source-verified.
- **Exact fix:** give disease a live bounded writer, e.g. in the agronomy Night pass call
  `recordBlockDiseasePressure` with a 0..100 increment derived from persisted field state (the
  disease component of `pestPressureComponents` when a stand exists, or a new shared-equipment
  residue record), taking `max(existing, increment)` so it never decreases for free. Otherwise
  delete the dead surface (`recordBlockDiseasePressure`, the disease alert branch and the
  `orchard_replant` host rows) and document the removal.
- **Positive regression:** a block with a persisted disease source reaches 50% → `perennial:disease`
  is high, factor ≤0.9, and a replant successor is stamped with nonzero disease; the stamp itself
  posts no ledger entry and the successor's establishment post is the existing equipment/cash cost.
- **Negative regression:** a clean block keeps `diseasePressurePct` absent, factor exactly 1, no
  disease alert and no ledger entry.

## C3 (Medium) — The block-aware frost harvest gate is helper-only; block harvest bypasses it

- **Where:** `frostHarvestGateForField` (`src/farmbench/engine/water-operations.ts:810-842`, no
  caller outside its file); `harvest_perennial_block` handler
  (`src/farmbench/tools/registry/perennial-blocks.ts:390-419`) calls `harvestBlock` directly;
  `harvestBlock` (`perennial-blocks.ts:962-1003`) has no frost check.
- **Caller chain:** tool → `harvestBlock` → lot. The annual work-order harvest paths call
  `frostHarvestGate` (`src/farmbench/tools/registry-work-order-harvest.ts:533, 874`), but the
  perennial path never does.
- **Persisted before/after:** block and lot are created with no frost stamp or override record;
  `frostHarvestGateForField` would return `gated/requiresOverride/qualityRisk/warnings` but nothing
  consumes it.
- **Ledger/NAV effect:** a frost-day harvest mints the full lot value instead of a risk-adjusted one.
- **Evidence class:** source-verified.
- **Exact fix:** add `frostOverride` to the harvest tool schema; in the handler call
  `frostHarvestGateForField(field, dailyWeather(context.seed, state.clock.day).tMinC, frostOverride)`;
  return `FROST_RISK` when `requiresOverride`, and on override apply `qualityRisk` to the lot value
  (or stamp it on the lot) before inventory is written.
- **Positive regression:** harvest at forecast −4 °C → `FROST_RISK` with `requiresOverride: true`;
  with `frostOverride: true` the lot value is reduced by the published `qualityRisk`.
- **Negative regression:** forecast 5 °C → gate not triggered, lot unchanged.

## C4 (Medium) — A later milder frost lowers persisted injury for free; a pre-frost prune immunizes the year

- **Where:** `recordBlockWinterInjury` (`src/farmbench/engine/perennial-blocks.ts:696-718`, writes
  `frostInjuryPct: clamped`); same-year guard `blockWinterInjuryPctForCold` (`:744`); prune stamp
  (`:556-559`).
- **Caller chain:** agronomy Night (`agronomy.ts:1370`) → `winterInjuryStampedField` (`:760-777`) →
  `blockWinterInjuryPctForCold` → `recordBlockWinterInjury` → `perennialBlockFactor` (`:1490-1493`).
- **Persisted before/after:** year 0 frost −5 °C → `frostInjuryPct: 75`; year 1 frost −2.5 °C →
  overwritten to `13` (factor drag falls from 50% to 13%) without the paid prune. If a prune ran
  before the frost, `lastFrostInjuryYearIndex` blocks any new stamp that year.
- **Ledger/NAV effect:** harvest value rises after the overwrite with no posting; the prune case
  avoids a loss without a second posting.
- **Evidence class:** source-verified.
- **Exact fix:** in `recordBlockWinterInjury`, write
  `frostInjuryPct: Math.max(block.frostInjuryPct ?? 0, clamped)`; set `lastFrostInjuryYearIndex`
  only when the injury increases; clear only in `pruneBlock` and stop using the injury year stamp as
  a prune guard (track prune separately by `lastPruneSeasonStartYear`).
- **Positive regression:** 75% injury in year 0, then a mild year-1 frost → still 75%; factor drag
  unchanged and no ledger entry is posted by either stamp.
- **Negative regression:** paid prune → 0 (exactly one labor/cash entry); a later frost in the same
  year may stamp a new injury but never a lower one.

## C5 (Medium) — A skipped bearing year persists nothing until a later harvest

- **Where:** `recordBlockSkippedYear` (`src/farmbench/engine/perennial-blocks.ts:854-896`, no
  caller); `backfillSkippedYears` (`:932-959`) called only from `harvestBlock` (`:1045-1049`).
- **Caller chain:** none for the exported marker; the private backfill runs only inside a harvest.
- **Persisted before/after:** a bearing block with no harvest keeps `yieldHistory` unchanged (no
  marker, no penalty). At the next harvest the gap is backfilled as `{year, score:0, skipped:true}`.
- **Ledger/NAV effect:** none; the marker is inspectable history, not a charge.
- **Evidence class:** source-verified.
- **Exact fix:** call `recordBlockSkippedYear` from a Night pass (or when the harvest alert is resolved) when a bearing block reaches day 365 with no real record, and surface the marker in `perennialBlockView`/`get_perennial_status`.
- **Positive regression:** bearing block with no harvest at day 365 → skipped marker in `yieldHistory`, visible in status, excluded from the biennial mean, no ledger entry.
- **Negative regression:** a harvested year writes a real record and no skipped marker; a second call for the same year is a no-op (`:867-883`), with no second ledger entry.

## C6 (Medium) — Skipping thinning has no consequence because crop load starts at the target

- **Where:** `establishBlock` sets `cropLoadPct: profile.targetCropLoadPct` (`src/farmbench/engine/perennial-blocks.ts:454`); `thinFruit` is the only load writer (`:595-608`); overload term (`:1484-1487`).
- **Caller chain:** `thin_perennial_fruit` → `thinFruit` → `applyBlockWork`; omission leaves 68.
- **Persisted before/after:** load stays 68 → overload multiplier `1 − min(0.25,(68−68)×0.005) = 1`.
- **Ledger/NAV effect:** none from omission; only a deliberate `cropLoadPct > 68` call costs grade.
- **Evidence class:** source-verified.
- **Exact fix:** give the block a natural bearing-year load (e.g. a Night pass sets
  `cropLoadPct = max(current, target + min(25, 5 × ageYears))` at bloom) so the overload term is
  reachable by omission and thinning to 68 is a real paid recovery.
- **Positive regression:** skip the thin in a bearing year → load > 68 → factor penalty and lower grade; one thin labor/cash entry only when the thin is actually done.
- **Negative regression:** a juvenile block or a thinned block keeps the neutral multiplier and no care charge if no thin is called.

## C7 (Medium) — `chillHours` is published but never consumed

- **Where:** `PERENNIAL_PROFILES.cherry.chillHours = 1000` (`src/farmbench/engine/perennial-blocks.ts:164`); no engine reference (grep over `src/farmbench`).
- **Caller chain:** none.
- **Persisted before/after:** no chill state exists on the block; no before/after.
- **Ledger/NAV effect:** none.
- **Evidence class:** source-verified (prior F3 still open).
- **Exact fix:** consume chill in `perennialBlockFactor` or the bearing gate from a persisted chill accumulation (reuse `chillingHoursSincePlanting`/`vernalizationHoursDelta`), or remove the field from the profile and document that chill is unmodeled.
- **Positive regression:** a low-chill winter delays bearing or lowers the factor.
- **Negative regression:** a full-chill winter stays exactly neutral.

## C8 (Medium) — Fruit lots have no cold chain or holding loss

- **Where:** `FRUIT_INSTANT_SALE_BASIS` (`src/farmbench/engine/perennial-blocks.ts:308-312`); `sellPerennialFruitLot` settles `lot.valueCents` (`:1194`); `hold_produce` refuses cherry because `produceHoldingProfileForCrop` has no cherry profile (`src/farmbench/tools/registry/storage.ts:3143-3150`).
- **Caller chain:** harvest → lot → sale. No Night decay writer reads a cherry lot.
- **Persisted before/after:** lot value is identical after any holding time; no `storageQuality` is stamped.
- **Ledger/NAV effect:** no holding loss and no cooler cost.
- **Evidence class:** source-verified (prior F4 still open).
- **Exact fix:** add a cherry produce-holding profile and a Night decay pass (or an explicit cooler gate), or document the instant-sale limitation in `lat.md/crops.md` and the catalog so it is a stated product decision.
- **Positive regression:** hold a cherry lot warm for 30 days → value lower (or refused) with a notice.
- **Negative regression:** sell immediately → full book value, unchanged.

## C9 (Medium) — No stand-loss or block-death state

- **Where:** factor clamp (`src/farmbench/engine/perennial-blocks.ts:1514`); only `removeBlock` (`:1325-1463`) ends a block; `PerennialBlockState` (`src/farmbench/engine/state/field-state.ts:292-303`) has no stand status.
- **Caller chain:** none; even 100% frost injury + 100% disease leaves the block bearing at the 0.6 floor.
- **Persisted before/after:** no failure stamp; structure keeps its NAV.
- **Ledger/NAV effect:** no terminal loss; NAV is floored rather than failed.
- **Evidence class:** source-verified.
- **Exact fix:** add a persisted `standStatus?: 'healthy' | 'failed'` written when the factor reaches the clamp with injury ≥50 and disease ≥50 for N years; `harvestBlock` returns `STAND_FAILED`, and `removeBlock`/replant is the exit.
- **Positive regression:** repeated severe frost + disease → `failed`, harvest refused, notice names removal.
- **Negative regression:** a healthy or merely juvenile block never gets the status.

## C10 (Low) — Advisory yield entries can evict real harvest history

- **Where:** `recordBlockYield` appends and slices `:677-685`; `boundedYieldHistory` (`:906-925`) is used only by the backfill.
- **Caller chain:** `record_block_yield` (advisory) and `harvestBlock` (real) share the same writer.
- **Persisted before/after:** four advisory entries can push out the oldest real entry; the biennial mean then changes.
- **Ledger/NAV effect:** indirect through the next bearing year's ×0.9 decision.
- **Evidence class:** source-verified.
- **Exact fix:** route every write through one bounded insert that evicts advisory first, then skipped, then the oldest real entry.
- **Positive regression:** 4 advisory + 1 real entry retains the real entry.
- **Negative regression:** history stays year-ordered and ≤4.

## C11 (Low) — Perennial horizon is hardcoded to one crop year

- **Where:** `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365)` (`src/farmbench/engine/perennial-blocks.ts:110`); consumers `perennialBlockView` (`:1556`) and `perennialPaybackAlerts` (`src/farmbench/engine/observe-alerts.ts:1123`).
- **Caller chain:** status/view/alert.
- **Persisted before/after:** no state; the disclosure says "run horizon 1 year(s)" even in a 730-day run.
- **Ledger/NAV effect:** none (advisory).
- **Evidence class:** source-verified.
- **Exact fix:** derive the horizon from the run's configured days (state run config or an explicit horizon argument) instead of the 365-day calendar.
- **Positive regression:** a 730-day attempt reports 2 years and recomputes `bearsWithinHorizon`.
- **Negative regression:** the 365-day attempt still reports 1.

## C12 (Low) — `nextWindowOpen` reports a stale next opening while the window is open

- **Where:** `nextWindowOpen` (`src/farmbench/engine/perennial-blocks.ts:1634-1645`); used by the prune/thin/frost alerts (`:1690`, `:1706`, `:1722`).
- **Caller chain:** `perennialBlockAlerts` → observation alert.
- **Persisted before/after:** no state; day 360 inside the wrap window reports `nextOpenDay: 355`, `nextOpenYearIndex: yearIndex`.
- **Ledger/NAV effect:** none (misleading advisory).
- **Evidence class:** source-verified.
- **Exact fix:** when `inWindow(day,start,end)` is true, return `null` for the next opening (or the current day) instead of the window start.
- **Positive regression:** day 360 alert says the window is open now.
- **Negative regression:** day 200 still says day 355.

## C13 (Low) — Donation and paid disposal consume pledged fruit lots without the lien guard

- **Where:** `donate` product branch (`src/farmbench/tools/registry/community.ts:1386-1524`) and `disposePerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts:1257-1318`); by contrast `sellPerennialFruitLot` guards (`:1182-1185`) and `removeBlock` guards the structure (`:1353-1368`).
- **Caller chain:** `donate` → inventory removal; refused-lot branches → `disposePerennialFruitLot`.
- **Persisted before/after:** a pledged lot id disappears from inventory; the pledge marker remains.
- **Ledger/NAV effect:** donation removes inventory NAV with no cash; disposal posts 2,500¢ losses/cash. Neither mints cash, but lender collateral vanishes without a release.
- **Evidence class:** source-verified.
- **Exact fix:** call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` before consuming the lot at both outlets and refuse `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`.
- **Positive regression:** pledging `FRUIT-F-001-4` then donating it → refusal with the enabling tool.
- **Negative regression:** an unpledged lot donates/disposes exactly as today.

## C14 (Low) — The block invariant under-validates persisted history and injury

- **Where:** `src/farmbench/engine/state/invariants-extra.ts:530-547` checks crop id, training system, establishedDay, load 0..100, history length ≤4 and scores 0..1.
- **Caller chain:** `assertStateInvariants` at the Night close/snapshot.
- **Persisted before/after:** a corrupt `yieldHistory` (duplicate years, descending order, `advisory: 'yes'`), `frostInjuryPct: 140` or a fractional `cropLoadPct` passes today.
- **Ledger/NAV effect:** corrupt state could reach factor arithmetic and a wrong settlement.
- **Evidence class:** source-verified.
- **Exact fix:** also validate unique ascending years, boolean `advisory`/`skipped`, integer `cropLoadPct`, `frostInjuryPct` 0..100, non-negative `lastFrostInjuryYearIndex`, and an integer `lastPruneSeasonStartYear`.
- **Positive regression:** a state with duplicate years or injury 140 is rejected.
- **Negative regression:** a legal block (`history` ≤4, load 0..100) still passes.

## C15 (Low) — Status/payback realizable value ignores the training-system yield factor

- **Where:** `get_perennial_status` realizable = acres × yield × price (`src/farmbench/tools/registry/perennial-blocks.ts:642-649`) while establishment applies the cost factor (`:650-657`); `perennialPaybackAlerts` does the same (`src/farmbench/engine/observe-alerts.ts:1129-1131`).
- **Caller chain:** status/profile read and payback alert.
- **Persisted before/after:** no state; a pergola block is compared at 1.0× yield but 1.18× cost.
- **Ledger/NAV effect:** none (advisory), but the payback warning can be wrongly pessimistic.
- **Evidence class:** source-verified.
- **Exact fix:** multiply the realizable figure by `TRAINING_SYSTEM_FACTORS[trainingSystem].yieldFactor`.
- **Positive regression:** pergola realizable rises 15%.
- **Negative regression:** open_center is unchanged.
