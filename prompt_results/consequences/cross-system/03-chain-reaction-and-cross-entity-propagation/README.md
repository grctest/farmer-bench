# Consequence audit — chain reaction and cross-entity propagation

Static audit of `prompts/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md`.
Re-derived from current source and `lat.md` documentation on 2026-12-28.

## Run identity

These are the run settings the prompt prescribes for any future fixed-seed probe.
No probe was executed in this pass (see "Method").

| Knob | Value |
|---|---|
| Seed | `1` (repeat `2` and `3`) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` hardcodes it) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Observability | `full` |
| Livestock detail | `herd` (per prompt) — current `resolveRunConfig` forces `individual`, see coverage caveats |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for next-season cascades |
| Spatial/realism | `realism_v1` 1 m zones + grid for per-pen/zone/grid spread |

## Evidence classes

- **source-verified** — checked against definitions, callers and readers in the current
  `src/` tree. Every material coupling claim in this report is source-verified unless
  labelled otherwise.
- **committed-artifact** — stated by `lat.md/`, `README.md`, `CHANGELOG.md`, or the
  prompt itself; used for context only.
- **runtime-probed** — none. No fixed-seed dispatcher probe, test, lint, typecheck or
  `lat check` was run in this pass.
- **historical** — prior audit findings retained only to track resolution.

## Overall verdict

**Partially functional.**

- **Technical support (source-verified): Partially functional.** Every coupling row in
  the prompt has a persisted carrier and a live reader on the main outlet paths, and all
  seven coupling rows are reachable through a public tool or the Night tick. Two material
  gaps remain: the neighbour-trade/donation outlets bypass the herd-level livestock sale
  gate for raw livestock products (`trade_with_neighbour`, `donate_product`), and
  `HealthEpisodeState` has no closure writer (a material-vector episode blocks sales
  forever). The observation `saleGate` projection is also narrower than the authoritative
  `livestockSaleGate`, and the prompt's `herd`-detail run identity is not selectable because
  `resolveRunConfig` forces `individual`.
- **Economic result: Not re-probed.** Source-derived only. Ledger/NAV settlement anchors
  exist for every chain (once-keyed fines, drying fees, repairs, burst repair, uncovered
  obligations, neighbour standing in `environmentalQualityBreakdown`, and forced-liquidation
  `computeNav`). No numeric result is claimed without a probe.

## Coverage matrix (prompt section 2)

Legend: ✅ source-verified coupling complete; ⚠️ source-verified with an explicit gap;
❌ no verified carrier/reader.

| Coupling path | Verdict | Primary source anchors |
|---|---|---|
| Animal → herd/cohort | ⚠️ | `HerdState.disease`, `advanceHerdDisease`, `advanceHerdForTick`, `settleMortality`; `HealthEpisodeState` has no disease/closure writer |
| Herd → buyer/processor | ⚠️ | `livestockSaleGate` blocks `sell_product`/`cull`/`process`/`send_to_processing`; `trade_with_neighbour` bypasses the herd gate |
| Wet grain → bin/dryer/buyer | ✅ | `wetHoldingClockAtHarvest`, `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `dryGrainLot` |
| Broken machine → missed window | ✅ | `applyMachineWear`, `breakdownHazard`, `machinery-system` pause, `capacityResourcesForState`, `autoResumeDecision` |
| Water → soil → crop | ✅ | `checkIrrigationFeasibility`, `applyBurstFromField`, `burstUntilDay`, `waterStress`, `etWaterQualityFactor`, `isTrafficable` |
| Air/drift → neighbour | ⚠️ | `recordDriftComplaint`, `DriftComplaintChain`, `communityStandingMultiplier`, `standingCents`; no monetary fine unless a stop breach is also recorded; buy/sell multiplier publication differs |
| Shared people → capacity | ⚠️ | `workerAvailable`, `fatigueCapacityMultiplier`, `rollInjury`/`rollWorkerIllness`; owner injury is not modelled, and the two roll functions are module-private |
| Storage/finance → NAV | ✅ | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `postUncoveredObligation`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason` |

## Cross-system coverage caveats

- **No runtime probe.** All outcomes are source-derived. The prompt's "runtime is not
  re-probed unless explicitly authorized" default was applied.
- **Livestock detail.** The prompt's run identity says `herd`; `resolveRunConfig`
  (`src/farmbench/engine/run-config.ts:238`) unconditionally stamps
  `livestock: { detail: 'individual' }` and ignores `selection.livestockDetail`.
  `resolveLivestockDetail` defaults to `individual`. A `herd`-detail run cannot be
  constructed through the public dispatcher without a source change.
- **Owner vs worker injury.** `wellbeing-system` models owner fatigue/sleep debt and
  `workerAvailable` models hired worker injury/illness; it does not model owner injury
  (explicitly documented in `lat.md/community-welfare.md`), so N6 "injure the owner" is
  only testable as owner overload.
- **Material-vector episodes** are the only writer of `HealthEpisodeState`; ordinary
  disease (`herd.disease` from `advanceHerdDisease`/`report_disease`) never creates an
  episode, and `endedYearIndex`/`endedDay` are never written.
- **Fine parity.** A drift complaint produces standing loss and price/NAV effects, but a
  monetary fine is recorded only when a spray-stop breach runs `priceSprayStopBreach`.
- **Prior audit** is treated as historical; its three findings are re-checked in
  [findings-and-fixes.md](findings-and-fixes.md).

## Deliverables

- [verification.md](verification.md) — anchor and source checks, replay/year-boundary
  assertions, explicit non-re-probed statements.
- [findings-and-fixes.md](findings-and-fixes.md) — critical/high/medium/low findings,
  prior-audit status, exact fixes and regression pairs.
- [causal-chain-matrix.md](causal-chain-matrix.md) — the requested scenario matrix.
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

## Method

1. Read every non-test Markdown file directly under `lat.md/` plus root `README.md` and
   `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the
   implementation map.
2. Resolved every cited `src/...ts#symbol` against the current tree (presence, export,
   callers, readers).
3. Traced each coupling from trigger to persisted state to reader to settlement.
4. Did not modify `src/`, tests, catalogs, config, `lat.md/`, `README.md`, `prior/` or
   `probes/`. Did not run tests, lint, typecheck, `lat check`, full checks or providers.
