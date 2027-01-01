# The bin-and-silo steward farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/42-bin-silo-steward-farmer.md` for the narrow
stored-grain-guardian persona: prep and bait bins, store/haul grain, track the
wet-holding clock, aerate toward equilibrium, keep failed assets from rotting
the bin, age grade honestly, and sell before quality decays — over a 365-day
season through the public tool surface.

Re-derived **source-first** on 2026-12-29 from the current tree. All material
claims are marked:

- `source-verified` — read directly in the current `src/` and `lat.md/` trees
- `committed-artifact` — from an existing committed report or artifact
- `runtime-probed` — from a fresh fixed-seed dispatcher run
- `historical` — carried from an earlier audit and not re-established

> The per-stage documents (01–07) and the "Original audit verdict" below record
> the original 2026-12-29 audit. The current implemented state is in
> **Implementation status (2026-12-30)** and in [findings-and-fixes.md](findings-and-fixes.md).

No runtime probe was run for the original audit (no operator authorization for
a dispatcher probe, and no live provider was called). Every functional claim in
the original audit is `source-verified`; runtime success is explicitly **not**
claimed there.

## Implementation status (2026-12-30)

**Fully functional — technical support verified** (source-verified and
runtime-tested through the targeted unit/regression tests).

All seven findings from the original audit (F-01..F-07) are now implemented in
`src/` and covered by passing regression tests:

- F-01 — the pest-contamination buyer gate (`storagePestBuyerGate`) now runs
  through the shared `lotSettlementGuard`, the engine sale path and Night limit
  fills, so `sell_spot`, `sell_direct`, `settle_elevator` and resting limit
  orders all refuse `PEST_CONTAMINATED_LOT` with `enablingTool: 'manage_storage'`.
- F-02 — the storage-assignment invariant accepts a pounds oilseed lot in a
  bushel bin and normalises occupancy on `oilseedLbPerBushel`; non-oilseed unit
  mismatches still throw.
- F-03 — `prep_bin` idempotency keys on `(yearIndex, day)` plus the bait flag,
  so in-year bait upgrades and re-preps are possible.
- F-04 — bin-prep freshness is measured on absolute run days, so an in-window
  stamp survives the year boundary.
- F-05 — `manage_storage action=move` (and every capacity/desk readout) uses
  the shared `binOccupancyBu` bushel basis for pounds oilseed lots.
- F-06 — `get_bin_safety_status` resolves the regime-aware weather authority
  and uses the labelled provisional warm-grain assumption, never air
  temperature.
- F-07 — the agronomy storability sweep records loss without double-shrinking
  bushel/oilseed lots; the Night grain pass is the single quantity shrinker.

**Economic result:** not established here. No fixed-seed 365-day dispatcher
run was executed, so profitability remains unverified for this persona.

### Original audit verdict (2026-12-29, pre-implementation — historical)

**Partially functional** (source-verified, not runtime-probed).

- **Technical support:** the main bushel-grain conditioning loop (observe →
  prep → store → cool/aerate → age → sell) is wired end to end in source, but
  five real defects break parts of it: the pest-contamination gate is wired to
  hauling only (F-01), pounds-denominated oilseed lots trip the storage state
  invariant on commit (F-02), in-year bin re-prep is impossible (F-03), the
  prep freshness window collapses at the year boundary (F-04), and the `move`
  capacity math for oilseed lots is unit-blind (F-05). Two more Medium paths
  carry duplicate-shrink and observability drift (F-06, F-07).
- **Economic result:** **not verifiable** from source alone. Neither seed-1
  profitability nor generic reference profitability is established here. A
  fixed-seed 365-day dispatcher run (see [verification.md](verification.md) §
  "Planned probe") is required before any profitability claim.

## Planned audit configuration (for any future probe)

| Field | Value |
|---|---|
| Seed | `1` (example; run seed is authoritative) |
| Ruleset | `realism_v1` (default from `resolveRunConfig`) |
| Difficulty / observability | `standard` / `full` |
| Opening scenario | default `buildStartingState`: one 1,000 bu `grain_bin_hopper` bin, barn, machine shed, 4 fields |
| Horizon | 365 crop days, 4 phases/day (1,460 ticks) |

## Report contents

- [01-orientation.md](01-orientation.md) — `get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`
- [02-preparation.md](02-preparation.md) — `manage_storage action=prep_bin`, prep freshness, prep/baited multipliers, Night shrink consumption
- [03-intake.md](03-intake.md) — `store_grain`, `manage_storage action=move`, unit/capacity/spread/idempotency
- [04-holding.md](04-holding.md) — `manage_storage action=aerate`, equilibrium, fan cost, wet-holding clock, heating
- [05-failure-interaction.md](05-failure-interaction.md) — `inspect_infrastructure_asset`, `repair_infrastructure_asset`, failed-asset spoilage
- [06-quality-aging.md](06-quality-aging.md) — `advanceStoredCropQuality`, `grainGradeAfterAging`, `settlementGradeAfterStorage`, mixing dockage
- [07-profit.md](07-profit.md) — `sell_spot`, `schedule_delivery`/`haul_load`/`settle_elevator`, direct channels, NAV
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions
- [verification.md](verification.md) — symbol-anchor and evidence-class verification matrix

## Method

- Read all non-test `lat.md/*.md` design docs plus root `README.md` and
  `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md`, `tools.md` as
  the implementation map.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/NAV → `assertStateInvariants`.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.
- Did not run `bun test`, the full check chain, or a live model provider.

## Summary of fixes already landed before this audit

- **H-42-1** (caller-controlled aeration cost) — `source-verified` resolved:
  `aerateStorage`/`aerateGrainLot` read only `AERATION_FAN_COST_CENTS_PER_HOUR`
  and `AERATION_EXCHANGE_RATE_PER_HOUR`; caller keys are echoed in `ignoredArgs`.
- **M-42-2** (heating shrink) — `source-verified` resolved: `market-system.ts`
  applies `siloHeatingLossBu` and posts `SILO_HEATING` with a realized-loss
  amount and `enablingTool: 'manage_storage'`.
- **M-42-3** (bin-prep stamp + empty-bin fraction) — `source-verified`
  **partially fixed, still open**: the Night multiplier now receives the stored
  quantity so the empty-bin fraction is enforced on both the prep tool and the
  Night caller, but the year-only prep stamp still mis-prices cross-year
  freshness and in-year re-prep is blocked (see F-03 and F-04).
