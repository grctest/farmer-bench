# weed-tool ladder and resistance — FarmBench individual-entity readiness audit

**Entity under audit:** the herbicide / weeder / hoe ladder and same-mode
resistance (a soil-state weed mechanism, not a weed-program strategy).
**Prompt:** `prompts/plan-prompt/weed-03-weed-resistance.md`.
**Method:** source-first, source-verified audit of the current tree; no tests,
no check chain, no live provider and no fixed-seed dispatcher probe (the
operator forbids tests and did not authorize a runtime probe). Runtime
behavior was **not re-probed**; where a claim needs a run it is labelled
`not verifiable` / source-derived only. Prior report files in this folder were
read as historical leads only and never used to establish current status.

## Persona / configuration record

| Field | Value |
|---|---|
| Seed | `3` (fixed; committed reference fallback seed) |
| Ruleset | `standard` (the prompt's opening `standard`; `realism_v1` grid/zone truth is additive) |
| Opening scenario | Canonical opening farm; a row-crop field (e.g. `corn` / `soybean`) with the published `waterhemp` weed profile and an opening `weedSeedbank` of `DEFAULT_WEED_SEEDBANK = 0.15` |
| Horizon | 365 days, 4 phases/day (M/A/E/N + R), one season; a second season is required for cross-season carryover |
| Runtime probe | Skipped — no dispatcher probe, no live model; economics not runtime-probed |

## Overall verdict

- **Overall: Partially functional.**
- **Technical support:** the current-season mechanism is fully wired —
  `resistanceFactorAfterSpray` (same-mode trip `2`, under-dose `+0.15`,
  tank-mix `+0.05`) has two live production callers and the ladder tool cost
  is charged through real work orders. The published multi-season
  `projectResistanceTrajectory` has **no production caller**, so no
  cross-season projection reaches settlement or an agent-visible readout.
- **Economic viability: not established.** No fixed-seed 365-day run was
  executed; a fixed-seed *proxy* resistance lens exists
  (`v6-spray-resistance-care-farmer`) but prices an avoided-loss proxy, not a
  settled resistance cash flow.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and state | fully functional | [stage-01](stage-01-identity-and-state.md) |
| 2 | Dynamics and live callers | fully functional | [stage-02](stage-02-dynamics-and-live-callers.md) |
| 3 | Advisory separation | partially functional | [stage-03](stage-03-advisory-separation.md) |
| 4 | Control decision and economics | partially functional | [stage-04](stage-04-control-decision-and-economics.md) |
| 5 | Cross-season persistence | fully functional | [stage-05](stage-05-cross-season-persistence.md) |
| 6 | Observation and alerts | partially functional | [stage-06](stage-06-observation-and-alerts.md) |
| 7 | Failure modes and recovery | partially functional | [stage-07](stage-07-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | not verifiable | [stage-08](stage-08-profit-invariants-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Open findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 2 | WR-01, WR-05 |
| Low | 2 | WR-03, WR-04 |
| Resolved since prior audit | 1 | WR-02 |

## Entity anchors (source-verified)

- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`,
  `#RESISTANCE_SAME_MODE_TRIP` (2), `#RESISTANCE_UNDERDOSE_INCREMENT` (0.15),
  `#WEED_TOOL_ECONOMICS` (weeder 800 / hoe 1,400 / herbicide 2,800 cents/ac),
  `#weedToolDecision`, `#weedPassChargeCents`, `#weedStageFromSeedbank`.
- `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (lines 669, 720),
  `#weedCompletionCharges`, `#priorYearResistanceAdvisory`.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applySprayToZones`
  (line 860) — second live resistance caller.
- `src/farmbench/engine/crop-operations.ts#weedResistanceForOrder` —
  mechanical `weedResistance` stamp (`resistanceStampAfterPass`,
  `crossFieldResistanceUplift`).
- `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (1294–1329) —
  published multi-season projection with no production caller.
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision`,
  `#sprayThresholdBlock` (`RESISTANCE_LIMIT`, `SCOUT_REQUIRED`).
- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`,
  `#projectWeedSeedbank` (advisory).
- `src/farmbench/engine/tick.ts#runTick`,
  `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`.
