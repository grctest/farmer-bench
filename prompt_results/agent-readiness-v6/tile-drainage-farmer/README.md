# Tile-drainage farmer — agent readiness v6

## Overall verdict: Partially functional

The drainage loop is largely live through the public tool surface: tile installation posts catalog-derived cost, outlet/block settings change effective drainage and soil water, storm blowouts create repair work, and fields reopen sooner through live agronomy and work-window reads. The gaps are a caller-controlled tile design with no published bounds, an auto-queued repair order without an activation path, dead maintenance/runoff helpers, and the absence of any persona-specific profitability evidence. Source-only audit; no runtime success is claimed.

- **Technical support:** Partially functional — install/outlet/block/blowout/repair all reach real state, but design bounds and repair-order activation are incomplete.
- **Economic viability:** Not verifiable — no tiled-vs-neglected counterfactual or drainage-specific NAV signal exists; the committed reference year is profitable only on seed 3.

## Scope

Persona: a wet-field drainer whose only edge is trafficability (tile, controlled outlets, blowout repair, ditches/waterways). Out of scope: irrigation scheduling, fertility, pest control, marketing, household life and succession. Horizon: 365 days, four phases, seed 1 example only as a recorded persona intent (no probe executed).

## Method and evidence

Read the assigned prompt in full; non-test `lat.md/` docs; root `README.md` and `CHANGELOG.md`; and current `src/` registries, dispatch plumbing, engine helpers, Night passes, observation, settlement and invariants. Prior `agent-readiness-v4` findings were consulted only after current-source analysis and used solely as leads. No tests, full check chain, CLI, scripts, runtime probes or live providers were run.

Evidence labels used: **source-verified** (traced in current source), **committed-artifact** (read from `docs/reference/scripted-year-baseline.json` or repository docs), **historical** (prior audit, not current evidence). No claim is **runtime-probed**.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Installation | Partially functional | [stage-2-installation.md](stage-2-installation.md) |
| 3 Operation | Partially functional | [stage-3-operation.md](stage-3-operation.md) |
| 4 Failure | Partially functional | [stage-4-failure.md](stage-4-failure.md) |
| 5 Infrastructure | Partially functional | [stage-5-infrastructure.md](stage-5-infrastructure.md) |
| 6 Field payoff | Partially functional | [stage-6-field-payoff.md](stage-6-field-payoff.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **TD-01 (High):** `install_tile` accepts caller-supplied spacing/depth/drainage coefficient with only positivity validation, so design physics is caller-forged at fixed catalog cost.
- **TD-02 (Medium):** storm blowout auto-creates a `repair_tile` work order with no bound machine/operator and no work-order activation alias; the direct `repair_tile` tool is the actionable path.
- **TD-03 (Medium):** `drainageNightEffects`, `tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents`, `decayTileCondition` and `yardRunoffRouting` have no production callers.
- **TD-04 (Low):** the compact `buildObservation` field projection omits outlet settings and inspection dues; `get_field_status` still exposes raw drainage.
- **TD-05 (Medium):** no persona-specific workable-days/profit counterfactual; reference seed 1 is unprofitable.

See [findings-and-fixes.md](findings-and-fixes.md) for ranked fixes and [verification.md](verification.md) for evidence and limits.
