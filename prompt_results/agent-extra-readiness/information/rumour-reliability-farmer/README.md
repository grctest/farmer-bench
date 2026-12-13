# Rumour-reliability farmer - fresh audit

Lens: rumours carry a usable trust signal and event knowledge flags actually
change decisions.

Method: source-only audit against `lat.md` (non-test docs) and the current
source tree. No app run, no dispatcher probe, no live provider: every claim is
file/symbol-verified with a live-caller chain, and runtime behavior is marked
**not re-probed** (batch rules forbid running the suite or the game). The
persona is an AI agent playing a fixed-seed 365-day season through tool calls,
reading seeded briefing rumours, weighting them by reliability, attending events
and checking whether the flags change a real risk rate or work order.

Target: `prompt_results/agent-extra-readiness/information/rumour-reliability-farmer/`

## Verdict

The rumour trust signal is delivered and readable, and event attendance is a
real paid, hour-consuming state mutation that grants a flag. Two limits matter:
the flag's only live consumer is advice precision (no work order, risk gate or
settlement reads it), and the price-rumour truth draw is recomputable from the
published run seed, which bypasses the reliability band for an RNG-aware agent.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | partial - rumour items only via get_observation |
| 2 Seeded generation | [02-seeded-generation.md](02-seeded-generation.md) | works |
| 3 Trust signal | [03-trust-signal.md](03-trust-signal.md) | works, bypassable via seed |
| 4 Tool exposure | [04-tool-exposure.md](04-tool-exposure.md) | works |
| 5 Event flags | [05-event-flags.md](05-event-flags.md) | works |
| 6 Flag effect | [06-flag-effect.md](06-flag-effect.md) | partial - advice fidelity only |
| 7 Decision and settlement | [07-decision-and-settlement.md](07-decision-and-settlement.md) | partial - no work-order effect |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - no automated evidence |

Findings: [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Rumour engine: `src/farmbench/engine/info-network.ts#seededBriefingRumours`
- Rumour delivery: `src/farmbench/tools/registry/observe.ts:347` (get_observation)
- Event tool: `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries`
- Flag consumer: `src/farmbench/tools/registry/info-advice.ts:566`
- Design doc: `lat.md/information-programs.md#Advice and rumours`
