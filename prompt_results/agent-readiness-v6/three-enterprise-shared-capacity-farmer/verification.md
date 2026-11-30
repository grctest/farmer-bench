# Verification — three-enterprise shared-capacity farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b170eff` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `scheduler.md`, `machinery-labor.md`, `enterprise-economics.md#Ancillary income`, `state-seams.md`, `scoring.md`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F105-01 and checked non-findings. |
| committed-artifact | `lat.md`/CHANGELOG closure and NAV notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier audit folders, leads only. |

## Recorded persona parameters

Seed `7`, ruleset `standard`, opening `default mixed farm`, horizon `365 days (yearIndex 0)`; contended resource = crew/machine/truck slots and farm power. No `bun test`, full check chain, live model or fixed-seed season run.

## Source-level checks establishing F105-01

- `generatorBurnForNight` (`power-system.ts:203`) draws fuel from one `power` state; `generatorUsable` (`:124`) checks one farm-level reservoir.
- `ancillaryIncomeCents` (`ancillary-income.ts:55`) applies one phase/season cap; consumers at `custom-job-market.ts:405` and `finance.ts:2156` post one farm-level amount.
- No caller passes an enterprise id to these helpers; no per-enterprise cost-allocation symbol exists.

## Limits

Source reasoning establishes the single farm-level debit and the absence of allocation; it cannot prove a three-enterprise dispatcher path succeeds at runtime, that one season pays back, or that arbitration behaves correctly under a live fixed seed. Economic verdict: **Not verifiable**.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `capacityResourcesForState`, `generatorBurnForNight`, `ancillaryIncomeCents`, `computeNav`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
