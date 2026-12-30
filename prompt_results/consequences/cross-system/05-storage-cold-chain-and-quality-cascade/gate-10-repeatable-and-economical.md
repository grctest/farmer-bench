# Gate 10 — Repeatable and economical

**Gate result: Not verified at runtime (source-verified determinism only).** The cascade
is implemented on seeded, tick-keyed draws and bounded loops, so a second cycle or a
730-day run should terminate and reproduce; this was not probed.

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | `end_day`, `advance` phase tools (dispatcher-owned), `get_observation`; repeat of any recovery/sale tool |
| Registration / availability | `clock`/scheduler tools; phases M/A/E/N via `clock.ts#PHASE_WINDOWS` |
| Engine mutation | seeded draws via `core/rng.ts#uniform` and `engine/system-seed.ts#systemSeed`; night loops (see below) |
| Scheduler / Night caller | `systems.ts` system list: markets, agronomy, labor (post-harvest/forage), livestock, apiary, machinery, finance, scheduler, climate |
| Persisted state | `clock` (`yearIndex`, `day`, `phase`, `ticks`); every lot/hold/stamp; `ledger`; `notices`; `dryingBatches`; `elevator.settlements` |
| Observation / alert | bounded notices (`appendBoundedMarketNotices`, per-day notice ids) |
| Recovery action | once-key guards prevent repeated settlement |
| Buyer / disposal gate | deterministic gates; no wall-clock time |
| Ledger / NAV | `computeNav`/`forcedLiquidationNav`; no unbounded repeat posting |
| Evidence class | `source-verified` for determinism/bounds; `runtime-probed`: none |

## Determinism and termination sources

- **Seeded draws:** every random outcome (`inspectionDefectReveal`,
  `forage.spoilage`/`forage.combustion`, `processorPickupOutcome`,
  `residueTestOutcome`, `binPrep`) calls `uniform(seed, domain, day, key, index)` — same
  seed/day/id ⇒ same draw. `systemSeed(context)` derives a per-system seed from the run
  seed.
- **Tick-keyed state:** wet clocks, grain shrink, silage/forage spoilage, post-harvest
  expiry, flower decay (`lastFlowerDecayOrdinal`), market grade aging
  (`lastMarketGradeAgeOrdinal`), and aeration fan hours are keyed on day/ordinal so a
  repeated tick in the same day is a no-op.
- **Bounded loops:** `MAX_CO_STORED_MATE_RISK_INDEXES` (16), `AERATION_MAX_FAN_HOURS_PER_DAY`
  (24), `MAX_FORAGE_LOTS`, `FORAGE_STORAGE_CAPACITY_KG`, `MAX_POSTHARVEST_LINES` (8),
  `POSTHARVEST_MAX_RETAINED_DAY_KEYS` (3), `MAX_DRYER_BUSHELS_PER_CALL`. Lot
  `param` bounds (quantity ≤ 0 filtered, `storageLossPct` ≤ 0.95, `chillingPct` ≤ 0.30).
- **Crop-year boundary:** `clock.ts#advancePhase`/`clockAtTick` rolls `yearIndex` at 365
  days with no inventory reset; absolute ordinals are used everywhere days are compared,
  so the same cascade continues into year 2.
- **No wall-clock / network:** all expiry and pricing use `state.clock`, catalog data and
  persisted state.

## Economic-support note

- Support cost is separate from the run's economic result: the seed, ruleset, opening
  state, perturbation and horizon are fixed; the probe's own token/compute cost is not a
  farm ledger entry. No such cost was measured in this pass.
- A second cycle (repeat `dry_batch`, repeat `settle_elevator`, repeated Night
  observation) is idempotent by the once-key rules in Gate 9.

## Non-verification statement

No 365-day, 730-day, seed-2 or seed-3 run was executed; `lat check`, tests, lint,
typecheck and providers were not run. Therefore termination, determinism and economy are
asserted only from the source bounds above, not measured.
