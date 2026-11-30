# Verification — feedlot finishing farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `plan-prompts.md#Animal entities`, `livestock-systems.md#Nutrition and growth`, `#Genetics and breeding`, `#Movement, processing, and reportables`, `community-welfare.md#Animal care`, `remediation-state.md#Agent-readiness v4 wave 1`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F103-01/02/03, resolved-status re-checks. |
| committed-artifact | `lat.md` wave-1/wave-4 claims; CHANGELOG. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model, or fixed-seed season run.

## Direct source chain establishing F103-01

1. `advanced-reproduction.ts#breedable:116-126` includes `'feedlot'` in the `'cow'` return branch (line 120).
2. `registry-livestock-sales.ts#breedingSpeciesForHerd:1343-1357` also maps `'feedlot'` → `'cow'`.
3. `livestock-breeding.ts#advanceHerdGestation` adds calves from a breeding record; breeding tools are registered and reachable.
4. No `FEEDLOT_NOT_BREEDABLE` string exists in current source. Therefore a bought-in feeder herd has a live calving path. This is a source-level scope violation, not a runtime inference.

## Re-check of prior findings

| Prior item | Current status | Basis | Evidence |
|---|---|---|---|
| Feedlot calving branch | **Open as F103-01** | mapper comparison | source-verified |
| Switch penalty health-only | **Open as F103-02** | `herdDiscipline:372-378` | source-verified |
| Caller phase label | **Open as F103-03** (refined: `phaseGainFactor` inert) | `registry-livestock.ts:571-576,743,810` | source-verified |
| Feeder age/weight defaults | **Resolved (wave 1)** | `FEEDLOT_PURCHASE_WEIGHT_KG:45` | source-verified + committed-artifact |
| Sale-gate parity | **Resolved** | `livestock-sale-gate.ts` single authority | source-verified |

## Limits

No runtime success is asserted. Source reasoning establishes the scope violation and discipline gaps; it cannot prove a buy→feed→sell path succeeds, that calves are actually born at runtime, or that finishing pays back. **Economic verdict: Not verifiable.**

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `breedable`, `breedingSpeciesForHerd`, `rationSwitchPenalty`, `herdDiscipline`, `cattlePhaseGainFactor`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
