# Verification — apiary-to-orchard pollination-grade farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b170eff` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `crops.md#Orchard and perennial husbandry`, `enterprise-economics.md#Apiary quality`, `weather.md#Daily weather`, `scoring.md`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F106-01, F106-02 and checked non-findings. |
| committed-artifact | `lat.md/remediation-state.md` closure claims. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier audit folders, leads only. |

## Recorded persona parameters

Seed `7`, ruleset `standard`, opening `mixed crop farm with apiary and perennial fruit block`, horizon `365 days (yearIndex 0)`. Recorded bearing status: apple 4y / grape,peach 3y / cherry 5y → `NOT_BEARING` all season; strawberry 1y provisional. No `bun test`, full check chain, live model or fixed-seed season run.

## Source-level checks establishing findings

- F106-01: `harvestBlock` rejects `age < bearingAgeYears` (`perennial-blocks.ts:477`); profiles at `:95-140`; provisional disclosure at `:125-136`.
- F106-02: `contractBloomSpray` evidence consumed at `bees.ts:1504-1547`; no spray term in `crop-completion-harvest.ts:1037-1048`.

## Limits

Source reasoning establishes the wiring, the bearing impossibility and the fee-only spray effect; it cannot prove a dispatcher path succeeds at runtime, that a provisional strawberry band is economically sound, or that a real orchard pays back in one season. Economic verdict for a standard orchard: **Not verifiable**.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `contractBloomSpray`, `rentedHivesForField`, `harvestBlock`, `settledValueFactor`, `computeNav`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
