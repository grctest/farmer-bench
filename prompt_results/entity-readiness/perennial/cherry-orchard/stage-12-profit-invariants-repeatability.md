# Stage 12 — Profit, invariants and repeatability

**Result: not verifiable (no runtime probe); economic viability not established.
Gates:** Exposed ✓ · Reachable ✓ (tools) · Executed not re-probed · Effective
source-verified for mechanics · Observable ✓ · Settled/durable partial (PC-02) ·
Repeatable source-verified across ticks, not run-verified across years.

**Evidence class:** source-verified for structure and arithmetic; all
runtime-success claims are explicitly absent.

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| One-year cherry reconciliation is impossible to monetise | age ≤ 1 < 5 within 365 days; `PERENNIAL_RUN_HORIZON_YEARS = 1`; no lot/cash path reachable | source-verified | pass (impossibility) |
| Block state survives a tick and phase | `field.perennialBlock` fields are preserved by handlers; `state/invariants.ts#assertStateInvariants` runs on validated ticks and delegates to `invariants-extra.ts:530-546`; `tick.ts#runTick` runs summary invariants every tick | source-verified | pass statically |
| Block state survives a year boundary | care guards are keyed by `clock.yearIndex` and `lastPruneSeasonStartYear` (wrap-aware); `field.lastPerennialHarvestYearIndex` / `lastPerennialRemovalYearIndex` persist independently of the block instance (`declare module` at `perennial-blocks.ts:78-90`) | source-verified | pass statically |
| Second cycle works | `establishBlock` permits a new block in a later year when the previous block was removed (`lastPerennialRemovalYearIndex !== clock.yearIndex`); history row carries disease pressure forward; `harvestBlock` allows a new lot id per year | source-verified | pass conditionally; not run-probed |
| Scoring includes block asset and liabilities | `scoring.ts#computeNav` sums `structures` (including `PERENNIAL-<field>`) in both bases and returns forced-liquidation haircuts; removal posts cash against `equipment` | source-verified | pass with PC-02 |
| Guard paths fail safely | stage 11 matrix; no failed action mints lot/cash | source-verified | pass |
| Fixed-seed 365-day run reaches terminal state without harness faults | no dispatcher probe performed (not authorized); no tests run | not probed | not verifiable |
| Technical support vs economic viability | technical support partial; economic viability not established from any seed or generic reference profit | source-verified posture | pass |

## Complete trace

- **Public tool / exact schema:** the full nine-tool surface audited in stages
  1–11 is available in `M/A/E` (reads in `'*'`); no separate multi-year tool or
  horizon-extension action is registered for cherry.
- **Registration and availability:** no per-attempt or per-year gating on
  perennial tools; `availableToolsForState` applies phase/domain/livestock rules
  only, so a second-cycle path is not hidden by a state predicate.
- **Handler / engine mutation:** handlers return replacement state which the
  dispatcher commits after validation and idempotency checks
  (`runner/dispatcher.ts#invokeTool`); the driver passes `session.run.seed` in
  `toolContext` so harvest noise is deterministic for a given seed.
- **Scheduler / Night caller:** `structure-wear-night.ts#structuresWearNight`,
  `events.ts#applyStructureWeatherDamage`, frost stamping via
  `agronomy.ts#winterInjuryStampedField`, and alert rebuilding via
  `observe-views.ts` are the Night/observation callers that carry block state
  across days, phases and years.
- **Persisted state and invariants:** `assertStateInvariants` plus
  `invariants-extra.ts` bound block identity, crop load, day, yield history,
  structures and ledger; no repair is performed by invariants (fail-fast only).
- **Observation / alert:** `perennialBlockView`, `perennialBlockAlerts`,
  `perennialPaybackAlerts` and `get_perennial_status` keep the horizon and
  payback visible across cycles.
- **Ledger / NAV settlement:** establishment, care, harvest, sale and removal
  postings are each single-posting; `computeNav` includes the block structure in
  both bases; PC-02 records the remaining NAV/exit basis discrepancy.
- **Exact source symbols:** `perennial-blocks.ts#establishBlock`, `#harvestBlock`,
  `#removeBlock`, `#recordBlockYield`, `#PERENNIAL_RUN_HORIZON_YEARS`;
  `core/calendar.ts#DAYS_PER_CROP_YEAR`; `engine/tick.ts#runTick`;
  `state/invariants.ts#assertStateInvariants`;
  `state/invariants-extra.ts#assertCropAnimalCareState`;
  `scoring.ts#scoreFarmRun`, `#computeNav`;
  `runner/dispatcher.ts#invokeTool`, `#invokeToolCore`;
  `season/attempt.ts#executeAttempt`.

## Reconciliation posture (source-only, not a simulated run)

For one 365-day cherry attempt the only honest reconciliation is: pay 2,000,000¢
× acres × training `costFactor` at establishment; optionally pay 26,000¢×acres
for one dormant prune and 28,000¢×acres for one thinning pass; carry a NAV
structure at the establishment basis; never harvest or sell; optionally remove
in a later year at condition-scaled resale. No revenue, receivable or fruit lot
is reachable in the scored horizon. Generic reference profitability and one seed
are explicitly not used to claim entity profitability.

## Notes

No new finding. PC-01 and PC-02 are carried from stages 5 and 9; PC-03 and
PC-04 from stages 2 and 8. Runtime reachability, idempotency under a real
dispatcher, and multi-year persistence were **not re-probed**, so no runtime
success is claimed.
