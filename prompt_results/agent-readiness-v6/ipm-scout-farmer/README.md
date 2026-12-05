# 40 — IPM threshold-scout farmer: audit result

**Overall verdict: Partially functional.**
**Technical support (separate): Partially supported — source-verified core loop, with material advisory/settlement divergence (H-40-1, H-40-2).**
**Economic viability (separate): Not established.** No runtime probe was run (hard constraint); neither seed-1 nor the generic scripted reference establishes persona profitability. README (committed-artifact) reports scripted seeds 1–3 unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents).

Evidence class throughout: `source-verified` unless labelled `historical`/`committed-artifact`. Runtime behaviour is **not re-probed** — no test/lint/provider/dispatcher probe was executed, per operator constraints. Seed/ruleset/horizon for any future probe: fixed seed (operator-chosen, not 1 by default), single ruleset (no `--ruleset` flag, README), opening scenario = standard FarmBench opening, horizon = 365 days. No such probe is claimed here.

Prior finding IDs are historical only: M-40-3 is re-verified resolved in source (see findings); H-40-1 persists in transformed form.

## Index
- 01-orientation.md — get_field_status / get_scouting_history / get_observation
- 02-scouting.md — scout_field vs scout_field_visit
- 03-thresholds.md — degree-day / leaf-wetness / economic threshold → treat/wait
- 04-treatment.md — spray_field + activate_work_order
- 05-alternatives.md — release_beneficials; weed work orders
- 06-trajectory.md — fieldMoaResistance vs projectResistanceTrajectory
- 07-profit.md — costs → quality/grade → sale → NAV
- findings-and-fixes.md — severity-ranked findings with exact fixes + regressions
- verification.md — what was/was not verified, dispatcher trace summary

## Shared plumbing (all stages, source-verified)
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 584) builds one immutable sorted catalog, throws on duplicate names (`TOOL_BY_NAME`, :641-650); `providerVisibleTools` (:771-773) = non-placeholder; `availableToolsForState` (:745-764) filters phase + `tool.available` + prerequisite domain + livestock-only set; `exportToolSchemas` (:837+) projects closed schemas. `src/farmbench/runner/tool-validation.ts#validateToolArgs` (:106) normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (:358) and Ajv-validates. `src/farmbench/runner/dispatcher.ts#invokeTool` (:967) → `invokeToolCore` (:1051): round budget, JSON/size limits, 3-strike lock, phase/bankruptcy/prerequisite gates, idempotency cache keyed by callId+content hash, rollback on batch failure (lat tools.md). Fallback schema keys live in the adjacent JSON imported by `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (:280) merged in `fallbackArgKeysFor` (:966) — parity is pinned by a committed schema-parity test (not run here; claim is source-verified structure, not runtime-probed parity).

## Gate summary
| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Orientation | Pass | Pass | Pass (read) | Partial | Partial | n/a | Not probed |
| 2 Scouting | Pass | Pass | Pass | **Fail (divergent thresholds)** | Partial | Pass (paid path) / free path uncharged | Not probed |
| 3 Thresholds | Pass (advisory) | Pass | Partial | **Fail for corn/soy disease + non-disease settlement** | Pass | n/a | Not probed |
| 4 Treatment | Pass | Pass | Pass | Partial (REI unified 12h) | Pass | Pass | Not probed |
| 5 Alternatives | Pass | Partial | Pass | Partial | Pass | Pass | Not probed |
| 6 Trajectory | Partial (projection live for prior-year seeding) | Pass | Pass | Partial | Pass | n/a | Not probed |
| 7 Profit | Pass | Pass | Pass | Partial | Pass | Pass | **Not established** |
