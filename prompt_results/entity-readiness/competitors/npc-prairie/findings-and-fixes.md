# Findings and fixes — `npc-prairie`

Re-derived from the current tree on 2026-12-28. Evidence classes:
`source-verified` for all open findings; no runtime probe was executed.

Severity scale: **Critical** (entity does not exist or corrupts state),
**High** (entity exists but the documented gate cannot pass), **Medium**
(observable/reporting contract broken or an economic mechanism is inert),
**Low** (accuracy/clarity gap with no economic path change).

## Open findings

### FP-01 — Medium — Published NPC return band is never disclosed to the agent

- **Where:** `NPC_ANNUAL_NAV_RETURN_BAND_BPS`
  `src/farmbench/engine/competitor-arena.ts:118-121`,
  `NPC_MARKET_RETURN_BAND_BPS` `:110`, provisional register entry
  `competitor-npc-annual-nav-return-bps`
  `src/farmbench/catalog/provisional.ts:586-593`,
  `LoadedCatalogBundle.provisionalRegister` `src/farmbench/catalog/loader.ts:399`.
- **What:** Stage 1 asks for the `npc-prairie` row to load with its published
  bands. The band constants and the provisional register exist, but no live
  tool or observation view reads them. `get_competitors`
  (`src/farmbench/tools/registry/advanced-systems.ts:3060-3214`) publishes
  rows, shares, clearing and relative ranks with no band field;
  `provisionalRegister` has no consumer anywhere in `src/`.
- **Why it matters:** an agent cannot tell whether a relative-NAV row is a
  bounded estimate or an exact NAV, so it cannot calibrate its own risk.
- **Fix:** in `competitorsTool`'s `get_competitors` response
  (`src/farmbench/tools/registry/advanced-systems.ts`), add
  `navReturnBandBps: NPC_ANNUAL_NAV_RETURN_BAND_BPS` and
  `marketReturnBandBps: NPC_MARKET_RETURN_BAND_BPS` (or per-row band sourced
  from `definition.provenance`), imported from
  `src/farmbench/engine/competitor-arena.ts`; alternatively surface
  `context.catalog.provisionalRegister` in the existing observability tools.
- **Positive regression:** for a run with `state.competitors`, `get_competitors`
  returns `navReturnBandBps = { min: -5000, max: 35000 }` and
  `marketReturnBandBps = 50`.
- **Negative regression:** for a state without `state.competitors`,
  `get_competitors` returns no fabricated band (absent or null), not a default
  that pretends the arena exists.

### FP-02 — Low — Shared-market basis is an advisory projection, not a settlement effect

- **Where:** `clearSharedMarket`
  `src/farmbench/runner/competitors.ts:172-223`; sole callers
  `get_competitors` `src/farmbench/tools/registry/advanced-systems.ts:3150-3154`
  and `relativeNavEvidence` `src/farmbench/validity/competitors.ts:37`.
- **What:** the 1,120-acre `npc-prairie` row (2,000 total arena acres) produces
  only `round(2000 × 0.12) = 240 bu/day` of NPC supply in the projection, and
  the returned `localBasisCents` is `projection: true`. The Night market
  settlement path does not call `clearSharedMarket`, so computed prices never
  move from arena supply.
- **Why it matters:** the "move the shared basis" leg of the Effective gate is
  currently a readout-only effect. This matches the docstring ("the Night
  market pass is the settlement authority") but is not obvious to an agent
  reading the tool description.
- **Fix:** either (a) wire `clearSharedMarket` into the Night market settlement
  pass as a bounded basis adjustment in `src/farmbench/engine/markets.ts`
  (apply `localBasisCents` to the settled spot price for the shared commodity),
  or (b) if advisory is intended, state it explicitly in the
  `get_competitors` description and in `lat.md/marketing-channels.md` next to
  the shared-market section, and keep the existing `projection: true` flag
  asserted in a test.
- **Positive regression:** a fixed-seed run's Night settlement for corn reflects
  the arena `localBasisCents` (or, for the doc-only fix, the tool response
  asserts `sharedMarketClearing.projection === true` and the description names
  the projection).
- **Negative regression:** with no `state.competitors`, the settlement price
  equals the unadjusted close (and `clearSharedMarket` is not invoked).

### FP-03 — Low — Per-owner elevator share uses an uncapped denominator

- **Where:** `competitorArenaSummary`
  `src/farmbench/engine/competitor-arena.ts:359-428` (`bookedUnitsByOwner` and
  `declaredUnits`, `:373-389`) vs `competitorElevatorQueueUnits`
  `:215-239` and `elevatorSlots` `:257-308`.
- **What:** the four-row catalog declares `1750 + 1000 + 2750 + 500 = 6000`
  owner units, yet each slot's `bookedUnits` is capped at `4000`
  (`competitorElevatorQueueUnits`). `bookedUnitsByOwner[].sharePct` is computed
  against the 6000 declaration, so `npc-prairie` shows `45.83%` while its share
  of the actual 4000 capped booking is `2750 / 4000 = 68.75%`. The summary's
  `elevatorBookedUnits` is the 7-slot total (28000) while owner rows are
  per-day — a reader cannot reconcile the two.
- **Why it matters:** an agent comparing `bookedUnitsByOwner` to
  `elevatorBookedUnits` sees numbers that do not add up, weakening trust in the
  contention readout.
- **Fix:** in `competitorArenaSummary`, compute each owner's share against the
  same capped pool used by the slot (`competitorElevatorQueueUnits({...})`) and
  publish both `declaredSharePct` and `slotSharePct`; label the totals
  `elevatorBookedUnitsPerDay` vs `elevatorBookedUnitsWindow`.
- **Positive regression:** for the shipped four-competitor catalog,
  `bookedUnitsByOwner` shares sum to 100% and
  `sum(bookedUnitsByOwner.bookedUnits) === slot.bookedUnits` (4000), with
  `npc-prairie` at 68.75% of the capped pool.
- **Negative regression:** a single-competitor catalog with
  `contractor_capacity_pct = 20` reports that competitor's capped slot share
  correctly (and does not divide by the uncapped declaration).

### FP-04 — Low — `navFor` and `scoreFarmRun` disagree on opening occupancy adjustment

- **Where:** `navFor`
  `src/farmbench/engine/state/nav.ts:35-45` calls
  `npcCapacityNavAdjustmentCents(state, raw.total)` for every state; `scoreFarmRun`
  `src/farmbench/engine/scoring.ts:1434-1440` forces
  `openingAdjustment = 0`.
- **What:** on a fresh run the arena has 4000/5000 occupancy (0.8), so
  `navFor(openingState,'holding').cents` is ~16 bps below `computeNav` while
  `scoreFarmRun(openingState, …).opening.total` is unadjusted. A tool that
  shows "current NAV" and the official score therefore differ by 0.16% at run
  open.
- **Why it matters:** an agent reading the observability view and the scored
  opening basis gets two different numbers for the same state, with no label
  explaining the difference.
- **Fix:** either stop adjusting the opening state inside `navFor` (pass a
  settlement flag, or key the adjustment off a terminal-only helper used by
  `withNpcCapacityAdjustmentForState` callers), or document the distinction in
  `lat.md/scoring.md` and label the `navFor` output as
  `occupancyAdjusted: true`.
- **Positive regression:** at day 1 with an arena,
  `navFor(openingState,'holding').cents ===
  scoreFarmRun(openingState, openingState).opening.total` (both keep the
  opening mark unadjusted), while the terminal basis still carries the 16 bps
  deduction.
- **Negative regression:** a state with no `state.competitors` produces
  `npcCapacityAdjustmentCents === 0` and identical totals from both paths.

### FP-05 — Low — Competitor state carries no debt component

- **Where:** `NpcCompetitorState`
  `src/farmbench/engine/state/advanced-systems-state.ts:158-171`;
  `competitorOpeningEconomics`
  `src/farmbench/engine/competitor-arena.ts:163-184`.
- **What:** the opening derives `navCents`, `cashCents` and `standing` from
  `starting_nav_cents` only; there is no asset/debt decomposition and no debt
  field. Stage 2's wording ("opening cash, debt and NAV") cannot be satisfied
  literally.
- **Why it matters:** the arena cannot model leverage or interest, and the NPC
  is strictly a scripted NAV path. This is consistent with the "scripted actor"
  scope but is a documented model limit the agent should be told.
- **Fix:** record the limit in `lat.md/events-markets.md` next to the
  competitor arena paragraph (and, if desired, add a
  `debtCents?: number` field defaulting to 0 with a bounded invariant) — no
  economic wiring is required.
- **Positive regression:** the arena summary/description states the scripted
  NAV model is leverage-free (or `debtCents` is present and 0 until set).
- **Negative regression:** a competitor row with no debt field is never treated
  as a hidden negative liability by `relativeNavRanking` or scoring.

## Resolved / invalidated from earlier passes

Verified resolved in current source (do not re-report as open):

- **NP-01 / NH-01 / NO-01 / NW-01 — dead farm-NAV lever.** `scoreFarmRun`
  applies `npcCapacityNavAdjustmentCents` (`scoring.ts:1439`) and returns
  unchanged state when no arena exists (`npcCapacityNavAdjustmentForArena`
  returns 0 for `undefined`; `npcCapacityNavAdjustmentCents` is gated on
  `state.competitors`).
- **NP-02 / NP-03 / NH-03 / NO-02 / NO-03 / NW-02 / NW-03 — unwired runner
  helpers.** `get_competitors` (`advanced-systems.ts:3103, 3150, 3156`) now
  calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking` on
  the live tool path.
- **NP-04 / NH-02 / NO-04 — single owner / zero occupancy.** `elevatorSlots`
  (`competitor-arena.ts:257-308`) sums all four catalog rows with per-owner
  booked units; `createCompetitorArenaState` is installed at run open
  (`facade.ts:200-208`) and `createCompetitorSystem` at the canonical tick
  (`facade.ts:314-317`, `systems.ts:283-285`, `tick.ts:26-43`). The only
  remaining caveat is that tick determinism is source-derived, not
  runtime-probed.
- **Prior-report F-01 / F-02 (unexported symbols).** Invalidated: `get_competitors`
  is a registered tool name (`competitorsTool` is an entry in
  `advancedSystemsToolEntries`), and `elevatorSlots` is a module-private helper
  in `competitor-arena.ts`. Neither is meant to be exported; their absence from
  the export list is not a defect.

## Fix ordering recommendation

1. FP-01 (observability contract — Medium)
2. FP-03 (reconcile published contention numbers — Low)
3. FP-04 (align observation and scored opening NAV — Low)
4. FP-02 (wire or explicitly document the advisory basis — Low)
5. FP-05 (document the leverage-free model limit — Low)

## Implementation status (2026-12-31)

Re-verified against the current tree after implementation. Every open finding
below ends in **Implemented and verified**; no finding is blocked. The original
audit evidence above is retained unchanged.

### FP-01 — Medium — Published NPC return band is never disclosed to the agent

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` now
    publishes `navReturnBandBps` (already present in the tree) and
    `marketReturnBandBps` (`NPC_MARKET_RETURN_BAND_BPS = 50`) beside the rows;
    both are `null` when `state.competitors` is absent. Imported
    `NPC_MARKET_RETURN_BAND_BPS`; the tool description now states the clearing
    is a projection whose pressure settles in the market pass.
  - Band constants and the provisional register entry were already defined in
    `src/farmbench/engine/competitor-arena.ts` and
    `src/farmbench/catalog/provisional.ts`; they are now read on the live tool
    path and cross-checked by the regression test.
- **Tests / evidence:** `tests/unit/entity-readiness/npc-prairie-readiness.test.ts`
  → "FP-01 published bands are disclosed beside the competitor rows" asserts
  `navReturnBandBps = { min: -5000, max: 35000 }`, `marketReturnBandBps = 50`,
  both `null` without an arena, and the provisional register entry value
  `-5000 to 35000 bps/year`. Pass.
- **Intentional behavior change:** additive response fields on `get_competitors`.

### FP-02 — Low — Shared-market basis is an advisory projection, not a settlement effect

- **Status:** Implemented and verified (settlement-effective path already in
  the tree; documentation/description completed).
- **Files / symbols changed:**
  - `src/farmbench/engine/market-system.ts#createMarketSystem` already feeds
    `npcMarketPressureBpsByCrop(source.competitors)` into
    `stepMarketPrices` on the Night pass, so the settled close moves with NPC
    supply; `clearSharedMarket` keeps `projection: true` as the readout beside
    the settled price.
  - `lat.md/events-markets.md` (`Supply shocks and competitors`) and
    `lat.md/scoring.md` now document the settled NPC market pressure and the
    clearing projection.
  - `get_competitors` description now names the projection explicitly.
- **Tests / evidence:** `npc-prairie-readiness.test.ts` → "FP-02 NPC supply
  pressure settles in the market pass" runs `createMarketSystem` on the same
  day with and without the seeded arena: the corn close is lower with the
  arena, `sharedMarketClearing.projection === true`,
  `npcMarketPressureBps < 0`, and `0` without an arena. Pass.
- **Intentional behavior change:** none beyond the description/documentation
  clarity; the projection flag is preserved.

### FP-03 — Low — Per-owner elevator share uses an uncapped denominator

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` now
    derives owner rows from the capped slot projection, publishes
    `slotSharePct` (same value as the legacy `sharePct`, now defined against
    the capped pool) and `declaredSharePct` (against the uncapped declared
    units), and publishes both `elevatorBookedUnitsPerDay` (first slot, what
    the owner rows sum to) and `elevatorBookedUnitsWindow` (seven-slot total);
    `elevatorBookedUnits` remains as the window alias. Added the private helper
    `competitorArenaDeclaredUnits`.
- **Tests / evidence:** `npc-prairie-readiness.test.ts` → "FP-03 per-owner
  elevator shares reconcile to the capped pool": owner units sum to
  `slot.bookedUnits` (4,000 on day 1), shares sum to 100% within 0.02,
  `slotSharePct === sharePct`, `npc-prairie` `declaredSharePct = 45.83`
  (2,750/6,000), single-competitor catalog reports a 100% slot share, and
  `competitorArenaSummary(undefined)` has no owner rows. Pass.
- **Intentional behavior change:** `bookedUnitsByOwner[].sharePct` now means
  the share of the capped slot pool (was the uncapped declaration share in the
  audit snapshot). The reported day-1 `npc-prairie` slot share is 47.95% under
  the daily occupancy model (not the snapshot's static 68.75%), and
  `declaredSharePct` records the 45.83% declared share.

### FP-04 — Low — `navFor` and `scoreFarmRun` disagree on opening occupancy adjustment

- **Status:** Implemented and verified using the report's documented-distinction
  option.
- **Files / symbols changed:**
  - `src/farmbench/engine/state/nav.ts#NavValue` gains
    `occupancyAdjusted: boolean`; `navFor` sets it from the applied
    `npcCapacityAdjustmentCents` and its `navSnapshot` doc explains the
    live-mark vs run-open-score distinction.
  - `lat.md/scoring.md` documents that the live mark is labelled and
    occupancy-adjusted while the scored opening basis stays unadjusted.
  - `tests/unit/engine/enh-nav-authority.test.ts` updated its stale
    `navFor === computeNav` expectation to the canonical occupancy-adjusted
    breakdown (and asserts the label).
- **Tests / evidence:** `npc-prairie-readiness.test.ts` → "FP-04 live NAV
  labels the occupancy-adjusted mark": `navFor(...).occupancyAdjusted === true`,
  `navFor(...).cents === computeNav + npcCapacityNavAdjustmentCents`,
  `scoreFarmRun(state,state).opening.total === raw computeNav`,
  `terminalBases.holding.total === navFor(...).cents`, and with no arena
  `occupancyAdjusted === false` with equal totals. Pass. Also
  `enh-nav-authority.test.ts` targeted test passes.
- **Intentional behavior change:** live NAV surfaces keep the pooled-occupancy
  deduction (consistent with `get_nav_breakdown` and `relativeNavRanking`) and
  now label it; the scored opening mark stays unadjusted.

### FP-05 — Low — Competitor state carries no debt component

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/competitor-arena.ts` already carried
    `COMPETITOR_OPENING_DEBT_PCT` and `competitorOpeningEconomics().debtCents`
    (aggressive 40% of NAV), persisted on `NpcCompetitorState.debtCents` and
    exposed by `get_competitors` through `publicCompetitorRows`.
  - `lat.md/events-markets.md` now records the leverage-free opening-debt model
    (15/25/40% by behaviour, no interest model).
- **Tests / evidence:** `npc-prairie-readiness.test.ts` → "FP-05 opening
  economics carries seeded debt" asserts the deterministic 40% opening debt and
  that the `npc-prairie` tool row exposes the same `debtCents`. Pass.
- **Intentional behavior change:** none (documentation + verification of the
  existing implementation).

### Already-resolved findings re-verified

- `tests/unit/engine/enh-competitor-arena-authority.test.ts` passes (15 tests):
  deterministic opening, idempotent advance, runner/engine parity, relative
  NAV, shared-market arena supply, copy-safety.
- `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` passes (9 tests):
  settlement-effective market pressure, one contractor authority, relative NAV
  occupancy, per-owner slot reconciliation, non-elevator mirror guard, catalog
  identity, band/provenance, seeded debt, per-basis occupancy adjustment.
