# Agent-readiness audit — The tile-drainage farmer (re-run, source-verified)

## Verdict

**Partially functional.**

- **Technical support:** The core drainage chain is wired end-to-end in current source: `install_tile` installs a persisted tile system and posts cash; `manage_water_ops` outlet/block/unblock settings reach `effectiveDrainageCoefficientMmPerDay` and the per-tick soil-water flux; `tileReopensField` feeds the trafficability gate that work orders and windows consume; storm blowout queues a repair and `repair_tile` restores capacity exactly once; ditches/culverts/lanes/entrances gate field work and derate drainage through persisted `assetServiceFactor`; Night settlement, invariants and NAV buckets have live callers. Two advertised sub-mechanics are nevertheless inert or misleading, and several accounting/observability seams drift from their docs.
- **Economic viability:** **Not verifiable in this pass.** No fixed-seed dispatcher season, lens counterfactual, or committed artifact was re-run. Source-derived cost facts are recorded in `07-profit.md`; they do **not** establish persona profitability, and generic reference profitability is not accepted as proof.

## Run parameters used for evidence

| Parameter | Value |
| --- | --- |
| Seed | `1` (prompt example; used only as a label for source evidence) |
| Ruleset | `standard` (default; spatial defaults 1 m cells with zones/grid) |
| Opening scenario | default `buildStartingState` / `createRun` opening — fields carry **no** `drainage` seam at start (grep of `src/farmbench/engine/scenario.ts` finds no `drainage:`), so tile must be installed through the public tool |
| Horizon | 365 days / 4 phases / 1,460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Dispatcher probe | **Not run.** Operator authorization was not given. All runtime-success claims are withheld. |

## Evidence labels

- **source-verified** — read directly in this checkout (`src/`, `lat.md/`, `README.md`, `CHANGELOG.md`).
- **committed-artifact** — a checked-in doc/artifact; dated evidence, not proof of current behavior.
- **runtime-probed** — executed here. **None.**
- **historical** — prior-report finding id or CHANGELOG claim, used as a lead only.

## Stage documents (one per prompt section 3 stage)

1. `01-orientation.md` — `get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, `get_infrastructure_status`
2. `02-installation.md` — `install_tile` aliases, bounds, frozen/cash gates, cost, ledger, phase locks
3. `03-operation.md` — outlet/block/unblock, controlled retention, live soil-water, trafficability, Night effects
4. `04-failure.md` — storm blowout, auto-queue, `repair_tile`, cost, activation, duplicate prevention
5. `05-infrastructure.md` — register/inspect/repair, seeded Night failures, derates, field blocking
6. `06-field-payoff.md` — trafficability → work windows → yield/erosion → harvest
7. `07-profit.md` — tiled vs neglected vs blocked vs repaired; costs, capital, NAV

Supporting: `findings-and-fixes.md` (severity-ranked, exact fixes, regression scenarios), `verification.md` (gate-by-gate verification, limits).

## Findings at a glance

| Severity | Count | IDs |
| --- | --- | --- |
| Critical | 0 | — |
| High | 2 | TD-04, TD-05 |
| Medium | 3 | D-01, TD-06, TD-07 |
| Low | 8 | TD-01/D-02, D-08, TD-08, TD-09, TD-10, TD-11, TD-12, TD-13 |

Top findings: **TD-04** (waterway/wet-spot geometry unreachable — every public install path pins both fractions at 0), **TD-05** (the "storm" blowout is a per-night roll with a 0.01 floor and no cooldown — ≈99% chance of at least one blowout in 365 nights at as-new condition with no storm), **D-01** (tile install/repair capitalize to the `structures` ledger account while NAV `structures` reads `state.structures[]`, so the cost never expenses and the two published views disagree).

## Resolved since prior audit (source-verified, do not re-report as open)

- **L-63-1 — `projectFieldBlocks` populates drainage fields from `field.drainage`.** Confirmed at `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (lines 3606–3625: `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked`, `outletControl`).
- **TD-03 — `drainageNightEffects` has a live Night caller.** Confirmed at `src/farmbench/engine/automation.ts` (import line 41, `advanceDrainageNight` lines 328–381, call from `runNightAutomations` line 557); `runNightAutomations` is itself called from `src/farmbench/engine/scheduler/index.ts#runScheduler` (line 2309).
- **M-63-1 — no longer reproduces.** Direct `repair_tile` refuses a second call with `NO_BLOWOUT` (`src/farmbench/tools/registry/infrastructure.ts:1058–1060`) and completes at most one bound order with `repairCostCents: 0` (lines 1090–1114), so the work-order settlement helper (`src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion`, lines 190–209) does not double-charge. Not re-reported.

## Scope guardrails observed

No audit of irrigation scheduling, fertility, pest control, marketing, home life, or succession except where a drainage decision directly changes the read. No source, test, catalog, config, or `lat.md/` file was modified. No tests, check chain, or model provider were invoked.
