# Observation surface - agent-readiness audit

Lens: every actionable `Observation` slice appears on a seeded run.
Persona: an AI agent on a fixed-seed (`--seed 1`) season reads the observation
each phase and cross-checks it against underlying state - readiness, pending
inputs, cash flow and active domains - requiring each to name a tool that can
act on it.

**Verdict: READY-WITH-GAPS.** The observation is a large, live projection with
domains, readiness, pending inputs, cash flow and per-field as-of stamps. The
main gap is that herd-care readiness collapses every due reason into one due day
and one generic enabling tool, so the agent knows *something* is due but not
which chore, when, or through which action.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | `get_observation` registered and dispatcher-routed. |
| 2 | Slice inventory | [02-slice-inventory.md](02-slice-inventory.md) | Broad projection; bounded slices. |
| 3 | Readiness visibility | [03-readiness-visibility.md](03-readiness-visibility.md) | Reasons collapse to one due day. |
| 4 | Pending inputs and cash flow | [04-pending-inputs-and-cash-flow.md](04-pending-inputs-and-cash-flow.md) | Both published with due days. |
| 5 | Domain slices | [05-domain-slices.md](05-domain-slices.md) | `domains`/`capabilities` published. |
| 6 | Enabling tools | [06-enabling-tools.md](06-enabling-tools.md) | Normalized, but readiness is generic. |
| 7 | Caching | [07-caching.md](07-caching.md) | Identity + option key, FIFO 16. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No committed slice-completeness probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
