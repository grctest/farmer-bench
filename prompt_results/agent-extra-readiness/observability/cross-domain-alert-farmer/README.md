# The cross-domain-alert-farmer - agent-readiness audit

**Lens:** the alert fan-in preserves severity order, uniqueness and
late-activating seams.

**Persona:** an AI agent playing a full 365-day season (`SEASON_HORIZON_DAYS`
= 365, `lat.md/season-workflows.md`) through the public tool surface with a
fixed seed. Each phase it reads the merged `Observation.alerts`, reconciles
them against the individual `*Alerts` feeds, and checks that a critical alert
from a domain that only activates late in the season still reaches it.

**Operator constraints in force:** read-only audit; no tests, benchmarks or
season simulations were run; every claim below is static evidence from the
checkout (source, docs, committed tests read but not executed). No
`--seed 1` probe is reported - where the prompt asks for one, the
file/symbol-level live-caller chain is given instead, which the prompt allows.

## Verdict: READY-WITH-GAPS

The fan-in is live and genuinely merges the whole farm into one list. It now
sorts by one comparator and collapses duplicate ids, and a critical zone alert
does keep its `critical` value. But the merged alert list is not a fully
trustworthy attention index yet:

- one merged work-order alert names a tool that does not exist
  (`get_zone_status`) and the fan-in performs no enabling-tool validation;
- the published severity type cannot express `critical`, the only value the
  zone feed emits for a top-rank alert;
- work-order and automation alerts carry no severity and therefore sort below
  `low`;
- the same herd withdrawal is published twice under different ids, and several
  late-activating domain alerts never enter the merged list at all;
- the observation has no alert cap or overflow marker, and the seed that
  drives several alert feeds is not threaded to every observation caller.

**Findings:** Critical 0 - High 1 - Medium 6 - Low 6.
See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | `get_observation` is registered, phase-`*`, dispatcher-routed and provider-visible; `mode: delta` is expressible. |
| 2 | Alert sources | [02-alert-sources.md](02-alert-sources.md) | 44 entries in the tail fan-in + 3 at final assembly = about 65 leaf alert sources; only zone briefings can emit `critical`. |
| 3 | Fan-in | [03-fan-in.md](03-fan-in.md) | `buildObservationTail` concatenates, infers enabling tools, sorts and merges; the final assembly merges and re-sorts again - with no cap. |
| 4 | Severity order | [04-severity-order.md](04-severity-order.md) | `alertPriority` is critical < high < medium < low < unknown; unknown is a hidden fifth rank and `critical` is outside the published type. |
| 5 | Uniqueness | [05-uniqueness.md](05-uniqueness.md) | `mergeAlertsById` keeps the highest severity per id; it cannot see semantic duplicates that use different ids. |
| 6 | Late-activating seams | [06-late-activating-seams.md](06-late-activating-seams.md) | Feeds are state-derived and rebuilt every read; late criticals come from zone/pen/withdrawal and are merged - but the seed and some sub-view feeds are not. |
| 7 | Action | [07-action.md](07-action.md) | Critical zone alerts name real tools; a blocked-order alert names a phantom one, and several feeds name no tool at all. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Unit tests pin merge and critical preservation; there is no 365-day alert-order evidence and no alert count in the observation. |

## Evidence labels

- **source-verified** - read directly in this checkout (path + symbol given).
- **doc-verified** - stated in the named `lat.md` document.
- **committed-test (read, not run)** - a committed test asserts the behavior;
  it was inspected statically, never executed.
- **runtime-probed** - none. No probe or season was run under the operator
  constraints.
