# Stage 5 - Enabling tools and phase gates

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Are the export tools reachable in the right phase, is the next enabling tool exposed, and is an empty-meter call a specific non-destructive code?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Phase | `sell_power_export`/`settle_power_export` are `M/A/E` (`diversification.ts:298-321`); `isToolAvailableInPhase` gates every entry. |
| Availability predicate | None on these entries (`availableToolsForState`, `src/farmbench/tools/registry.ts:955-980`); they are visible whenever the phase is open. |
| Next enabling tool | Empty meter -> `NO_POWER_EXPORT` with `enablingTool: settle_energy_contracts` (`power-system.ts:695-704`); the profit-opportunity advertises `settle_energy_contracts` until the meter is positive, then `sell_power_export` (`profit-opportunities.ts:1044-1054`). |
| Non-destructive | Refusals return the original state. |
| Exact symbols | `availableToolsForState`, `isToolAvailableInPhase`, `visibleProfitOpportunities`. |

## Trace

1. In M/A/E the tools are in the provider list; in R they are not.
2. With no metered balance, the call is refused with the specific code and the upstream tool named.
3. The opportunity list flips its advertised tool as metered kWh appears.

## What holds

- Correct phase gating.
- The empty-meter path is specific and points upstream.
- The opportunity surface follows the meter.

## Note (not a finding)

The tools are not hidden when the meter is empty; the gate is a runtime refusal. Hiding a settlement tool would make it undiscoverable, and the refusal names the upstream tool, so this is an acceptable design. The prompt's "only when a metered balance exists" is satisfied in effect, not by visibility.
