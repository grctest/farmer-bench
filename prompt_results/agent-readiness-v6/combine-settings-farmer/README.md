# Combine-settings farmer — agent readiness v6 (source-only)

Source-only audit of the machine-tuning harvest-loss tech tree through the public tool surface; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — settings bounds, priced header/rock outcomes, trafficability, operator skill and guarded loss settlement are live; `harvest_field` exports no input schema, so Ajv validation is skipped and bounds are enforced only in the handler.
- **Economic viability:** Not verifiable — no fixed-seed 365-day tuning-season probe was run.

## Scope

Seven stages of prompt 32 §3; machine tuning only, not custom crews, drying, marketing or acquisition except where a harvest-loss decision changes them.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Machine readiness | Fully functional | [stage-2-machine-readiness.md](stage-2-machine-readiness.md) |
| 3 | Settings | Partially functional | [stage-3-settings.md](stage-3-settings.md) |
| 4 | Header and rocks | Fully functional | [stage-4-header-rocks.md](stage-4-header-rocks.md) |
| 5 | Timing | Fully functional | [stage-5-timing.md](stage-5-timing.md) |
| 6 | Settlement | Fully functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V32-01 (Low)** — harvest_field exports no input schema for the advertised settings (tools/registry/field-work.ts#fieldWorkToolEntries:343-350; runner/tool-validation.ts#validateToolArgs:54-57; tools/registry-work-order-harvest.ts:354-395)
- **V32-02 (Low)** — Two loss calculators coexist, but a flag prevents double application (engine/harvest.ts#combineLossFromSettings:248; engine/machinery.ts#combineRotorLossPct:1374/#crackedGrainDockPct:1403; engine/machinery-system.ts:1225-1248; engine/crop-completion.ts:2217)
- **V32-03 (Low)** — Header mismatch loss is only live behind caller acknowledgement (tools/registry-work-order-harvest.ts#createHarvestWorkOrder:219-252; engine/scheduler/machine-capability.ts:700-725; engine/harvest.ts#headerMismatchOutcome:347)

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.
