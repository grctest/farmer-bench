# Cross-domain alerts - agent-readiness audit

Lens: the alert fan-in preserves severity order, uniqueness and late-activating
seams.
Persona: an AI agent on a fixed-seed (`--seed 1`) season reads the merged
alerts each phase, reconciles them against the individual `*Alerts` feeds, and
checks that a critical alert from a late-activated domain still reaches it.

**Verdict: READY-WITH-GAPS.** The fan-in is live, merges many feeds and sorts by
one severity comparator. But the merged observation list is never de-duplicated,
`AlertObservation.severity` cannot express `critical`, zone alerts downgrade
critical to high, and there is no cap or overflow marker.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Observation + per-domain status tools. |
| 2 | Alert sources | [02-alert-sources.md](02-alert-sources.md) | Dozens of `*Alerts` feeds. |
| 3 | Fan-in | [03-fan-in.md](03-fan-in.md) | Four streams concatenated then sorted. |
| 4 | Severity order | [04-severity-order.md](04-severity-order.md) | critical < high < medium < low; critical unrepresentable. |
| 5 | Uniqueness | [05-uniqueness.md](05-uniqueness.md) | Merge does not dedupe; prompt does. |
| 6 | Late-activating seams | [06-late-activating-seams.md](06-late-activating-seams.md) | Rebuilt from state, but severity ties. |
| 7 | Action | [07-action.md](07-action.md) | `enablingTool` normally resolved. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No merge-order probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
