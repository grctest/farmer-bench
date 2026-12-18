# Findings and fixes — peach orchard block

Severity ranking: Critical (core-loop blocker / state corruption / harness crash / money mint),
High (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low
(localized schema/document/helper drift). No Critical findings. All entries are
`source-verified` unless marked `source-derived`.

## PP-01 — High — three-year bearing gate makes fruit monetization unreachable in the scored horizon

- **Finding:** `PERENNIAL_PROFILES.peach.bearingAgeYears = 3`
  (`src/farmbench/engine/perennial-blocks.ts:153`) and
  `#harvestBlock:980–981` return `NOT_BEARING` while
  `clock.yearIndex - establishedYearIndex + 1 < 3`. `PERENNIAL_RUN_HORIZON_YEARS = 1`
  (`perennial-blocks.ts:110`), so no `FRUIT-peach-<year>` lot can be minted — and therefore
  no `sell_perennial_fruit` cash — inside a single 365-day run. The block is honestly
  disclosed as `noMonetizationPath` (`tools/registry/perennial-blocks.ts:589–591`),
  `bearsWithinHorizon: false` (`perennial-blocks.ts:1557`) and `paybackBeyondHorizon: true`
  (`tools/registry/perennial-blocks.ts:669–689`), so this is not a fake harvest. It is
  nevertheless an advertised capability that is dead in the benchmark's only horizon.
- **Caller chain:** dispatcher → `establish_perennial_block` → `harvest_perennial_block`
  → `sell_perennial_fruit`.
- **Persisted before/after:** block, age stamp and NAV structure persist; no lot or
  `crop_sales` posting exists in the run.
- **Ledger/NAV effect:** capital/NAV play only; no in-run revenue. Source-derived, not
  runtime-probed.
- **Exact fix:** either support multi-year attempts in the season orchestrator
  (`src/farmbench/season/orchestration.ts#orchestrateSeason`) so years 2–3 are simulated,
  or make the scoring path formally treat a juvenile peach block as a held capital asset
  with an explicit `noMonetizationPath` line on the score card (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
  Do **not** lower `bearingAgeYears` or grant an in-year fruit lot.
- **Positive regression:** a three-year attempt establishes, prunes/thins each care season,
  harvests in year 3 and sells one `FRUIT-peach-<year>` lot for book value.
- **Negative regression:** a year-1 `harvest_perennial_block` returns `NOT_BEARING`, mints
  no lot and posts no cash.
- **Evidence class:** `source-verified` (gate/disclosures) + `source-derived` (impossibility).

## PP-02 — Medium — removal never posts the wear disposal loss; `equipment` retains a residual

- **Finding:** `structuresWearNight` (`src/farmbench/engine/finance/structure-wear-night.ts:15–32`)
  lowers every structure's condition/resale through `applyStructureConditionWrite`
  (`src/farmbench/engine/machinery.ts:540–552`) with **no ledger posting**, and
  `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307–1365`) is likewise a pure
  state write. At establishment, `equipment` is debited the full
  `perennialBlockValueCents` (`perennial-blocks.ts:467–479`). At removal, `#removeBlock`
  credits `equipment` only `salvageValueCents = structure.resaleValueCents`
  (`perennial-blocks.ts:1372, 1417–1436`). The difference `navBasisCents − salvageValueCents`
  stays in the `equipment` asset account after the structure is gone. NAV itself is
  correct — `computeNav` structures (full basis) is offset by
  `environmentalQualityBreakdown.structureConditionCents`
  (`scoring.ts:569–577, 929–942`) — but the balance-sheet asset basis diverges from NAV and
  no disposal loss is recognised.
- **Caller chain:** dispatcher → `establish_perennial_block` → Night wear →
  `remove_perennial_block`.
- **Persisted before/after:** block and `PERENNIAL-<fieldId>` structure removed; field
  history/removal stamp written; `equipment` account still holds the wear haircut.
- **Ledger/NAV effect:** phantom ledger asset; NAV unchanged. No harness crash (all posted
  entries balance) and no money mint.
- **Exact fix:** in `removeBlock` (`src/farmbench/engine/perennial-blocks.ts:1417–1436`),
  extend the single balanced posting so `equipment` is credited the full `navBasisCents`,
  with `cash` debited `salvageValueCents` and `losses` debited
  `max(0, navBasisCents − salvageValueCents)`. Do not post when salvage and haircut are both
  zero. Keep the existing `sameYearRemovalChargeCents` logic.
- **Positive regression:** after a worn block's removal, `equipment` account returns to its
  pre-establishment balance and `losses` increases by exactly the wear haircut.
- **Negative regression:** a retry of `remove_perennial_block` returns
  `NO_PERENNIAL_BLOCK` and posts nothing; an establishment-year removal with same-year
  harvest still credits zero salvage.
- **Evidence class:** `source-verified` for postings and wear; `source-derived` for the
  residual arithmetic. This is an update of the prior "NAV basis vs removal resale"
  lead: effective NAV and salvage now converge, the open defect is the ledger residual.

## PP-03 — Low — `sell_perennial_fruit` has no required `lotId` alternative at the schema boundary

- **Finding:** unlike the other eight perennial tools, `sell_perennial_fruit`
  (`src/farmbench/tools/registry/perennial-blocks.ts:422–440`) declares no `inputSchema`
  and is absent from `REQUIRED_TOOL_ARGS`
  (`src/farmbench/tools/registry.ts:588–597`). Its generated schema includes `lotId`/
  `lot_id` from `COMMON_TOOL_ARG_KEYS` but does not require either. An empty native call
  reaches the handler with `lotId` undefined and returns the domain code `NO_SUCH_LOT`
  instead of a boundary `VALIDATION_ERROR` naming `lotId`.
- **Caller chain:** dispatcher → `sell_perennial_fruit` → `sellPerennialFruitLot`.
- **Persisted before/after:** none; rejection keeps state and cash unchanged.
- **Ledger/NAV effect:** none; agent friction / schema parity drift.
- **Exact fix:** add `sell_perennial_fruit: [['lotId', 'lot_id']]` to `REQUIRED_TOOL_ARGS`
  in `src/farmbench/tools/registry.ts` near line 597, or declare a closed `inputSchema`
  with an `anyOf` required group on the tool at
  `src/farmbench/tools/registry/perennial-blocks.ts:425`.
- **Positive regression:** `sell_perennial_fruit(lot_id='FRUIT-F-001-3')` passes validation,
  reaches the handler and settles at book value.
- **Negative regression:** an empty `sell_perennial_fruit` call fails at validation with
  path `/lotId` and no handler invocation.
- **Evidence class:** `source-verified`.

## PP-04 — Low — `chillHours` is published in the profile but has no engine consumer

- **Finding:** `PERENNIAL_PROFILES.peach.chillHours = 800`
  (`src/farmbench/engine/perennial-blocks.ts:148`) has no engine reader; `get_perennial_profiles`
  does not emit it and neither `perennialBlockView` nor `perennialBlockFactor` consumes it.
  No chill accumulation or warm-winter deficit exists for a block, so the advertised
  "800 chill hours" is a display-only profile constant. The prompt explicitly warns that a
  helper/constant without a live caller is not an implemented loop.
- **Caller chain:** none in `src/farmbench/**` (only a display path in
  `src/_astro/src/game/perennial-plan.ts`).
- **Persisted before/after:** no chill state; a warm winter leaves the factor unchanged.
- **Ledger/NAV effect:** none; missing consequence / materially misleading display.
- **Exact fix:** either accumulate winter chill on the block (a bounded persisted stamp
  written from Night weather) and apply a capped deficit term in `#perennialBlockFactor`
  (`src/farmbench/engine/perennial-blocks.ts:1466–1515`), or remove `chillHours` from
  `PERENNIAL_PROFILES` and label the frontend value explicitly as advisory display only.
  Keep any new term bounded and factored into the existing `[0.6, 1.2]` clamp.
- **Positive regression:** a cold-deficient winter lowers the block factor and fruit grade
  relative to a sufficiently chilled control on the same seed.
- **Negative regression:** a winter at or above the profile requirement leaves the factor
  exactly neutral versus the current baseline.
- **Evidence class:** `source-verified` (grep of all `src/farmbench/**` readers).

## Not re-reported — resolved in current source

- Advisory score validation plus ≤1 clamp on the stored harvest factor (prior P-01/P-02).
- `crop_id` alias and explicit `enforced: false` owner-hour disclosure (prior P-03/P-04).
- Tender-crop frost exposure through `FROST_TENDER_CROPS` / `frostHarvestGateForField`.
- "Documented age-based salvage": no such claim exists in current non-test `lat.md/` docs
  and no age term in `removeBlock`; not an open documentation defect.
- "NAV full basis vs removal resale mismatch": effective bases converge (see PP-02 note).
