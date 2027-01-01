# The planting-window farmer

Audit of `prompts/scenario-prompts/28-planting-window-farmer.md` against the current tree, re-derived **2026-12-29** from source only.

## Evidence baseline (applies to every file in this folder)

| Field | Value |
|---|---|
| Evidence class | `source-verified` (static read of the current tree) |
| Seed | none — no fixed-seed public-dispatcher run was authorized or executed |
| Ruleset | `realism_v1` (`src/farmbench/engine/state/advanced-systems-state.ts#RulesetId`) |
| Opening scenario | canonical `createOpeningState` opening (`crops-only-year` / `farm-year-1y` reference scenarios); not executed in this pass |
| Horizon | 365 days / 1,460 ticks; four-phase (M/A/E/N) clock |

No runtime probe was performed. Two **pure, non-mutating** module calls were used to read the exported
schema and the validation boundary (`exportToolSchemas`, `validateToolArgs`); they are labelled
`runtime-probed (pure boundary read)` where cited and do not establish dispatcher, scheduler or economic behaviour.

## Overall verdict

**Implemented and verified** — source-verified technical support is present end-to-end for all seven
stages, and all three findings from the 2026-12-29 audit (F28-A, L-01, L-02) are fixed and covered by
regression tests. V28-01 and V28-02 were re-confirmed fixed.

- **Technical support:** implemented across all seven stages; 0 Critical, 0 High, 0 open Low defects. F28-A (caller crop override) and L-02 (residual `finalPlantingOverride` parameter/type/invariant) are fixed; L-01 (replant schema/description drift) is verified resolved. Regressions added in `tests/unit/agent-readiness-v6-planting-window-farmer.test.ts`.
- **Economic result:** mechanics remain source-verified (timing→yield→coverage cost chain: late planting lowers `calibratedPlantingYieldFactor`, post-deadline planting applies `FINAL_PLANTING_VOID_FACTOR` and voids cover); no fixed-seed 365-day persona run was executed in this remediation pass.

## Stage verdicts (post-remediation)

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional in source; F28-A fixed and verified |
| 2. Window planning | [02-window-planning.md](02-window-planning.md) | Functional in source; L-02 fixed and verified |
| 3. Planting execution | [03-planting-execution.md](03-planting-execution.md) | Functional in source; final-planting override rejection re-confirmed |
| 4. Damage and replant | [04-damage-and-replant.md](04-damage-and-replant.md) | Functional in source; F28-A fixed and verified |
| 5. Coverage protection | [05-coverage-protection.md](05-coverage-protection.md) | Functional in source |
| 6. Heat at flowering | [06-heat-at-flowering.md](06-heat-at-flowering.md) | Functional in source |
| 7. Profit | [07-profit.md](07-profit.md) | Source-verified mechanics; persona economics not re-probed |

## Report contents

- [verification.md](verification.md) — anchor resolution, method, and evidence-class ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [01-orientation.md](01-orientation.md)
- [02-window-planning.md](02-window-planning.md)
- [03-planting-execution.md](03-planting-execution.md)
- [04-damage-and-replant.md](04-damage-and-replant.md)
- [05-coverage-protection.md](05-coverage-protection.md)
- [06-heat-at-flowering.md](06-heat-at-flowering.md)
- [07-profit.md](07-profit.md)

## Method

- Started at `TOOL_REGISTRY` and followed `providerVisibleTools` / `exportToolSchemas` /
  `availableToolsForState` / `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool`.
- Traced every named handler through engine mutation, scheduler/Night callers, observation, ledger,
  NAV and invariants, and grepped for production callers of every named helper.
- Re-derived all prior-audit statuses (`V28-01`, `V28-02`, `F28-A`) from current source; prior
  reports were not treated as proof.
- Did not run `bun test`, the full check chain, or a live model provider. Did not modify source,
  tests, catalogs, configuration, or `lat.md/`.

## Pre-remediation snapshot (2026-12-29 audit)

The original audit verdict and stage table are preserved here as historical evidence; the current
verdict above supersedes them.

**Overall verdict (pre-remediation):** Partially functional — source-verified technical support is
present end-to-end for all seven stages, but one Low defect remains open (`get_replant_advice` lets a
caller crop override the persisted stand crop) and no runtime evidence could confirm the
public-dispatcher paths or persona economics.

- **Technical support (pre-remediation):** source-verified implemented across all seven stages; 0
  Critical, 0 High, 1 open Low defect (F28-A), 2 minor schema/description drifts (L-01, L-02).
- **Economic result (pre-remediation):** not re-probed.

| Stage | Document | Verdict (pre-remediation) |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional in source; 1 Low defect (F28-A) in `get_replant_advice` |
| 2. Window planning | [02-window-planning.md](02-window-planning.md) | Functional in source |
| 3. Planting execution | [03-planting-execution.md](03-planting-execution.md) | Functional in source |
| 4. Damage and replant | [04-damage-and-replant.md](04-damage-and-replant.md) | Functional in source; F28-A live |
| 5. Coverage protection | [05-coverage-protection.md](05-coverage-protection.md) | Functional in source |
| 6. Heat at flowering | [06-heat-at-flowering.md](06-heat-at-flowering.md) | Functional in source |
| 7. Profit | [07-profit.md](07-profit.md) | Source-verified mechanics; persona economics not re-probed |
