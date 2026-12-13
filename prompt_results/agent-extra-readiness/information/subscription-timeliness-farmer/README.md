# Subscription-timeliness farmer - fresh audit

Lens: subscriptions buy real fidelity and timeliness, not just better-looking
metadata.

Method: source-only audit against `lat.md` (non-test docs) and the current
source tree. No app run, no dispatcher probe, no live provider: every claim is
file/symbol-verified with a live-caller chain, and runtime behavior is marked
**not re-probed** (batch rules). Persona: an AI agent on a fixed seed that
subscribes, pays visit costs and compares noise, lag and delivered values before
and after.

Target: `prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/`

## Verdict

Subscription fidelity and timeliness are live: the noise multiplier, lag
reduction and fee waiver all reach real reads and the cash debit is real. Two
metadata inaccuracies remain (a zero-cost source is labelled
"coveredBySubscription" with no subscription, and the subscribe response quotes
an expiry one day later than the stored one). No truth is revealed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | works |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | works |
| 3 Fidelity effect | [03-fidelity-effect.md](03-fidelity-effect.md) | works |
| 4 Timeliness | [04-timeliness.md](04-timeliness.md) | works |
| 5 Reading delivery | [05-reading-delivery.md](05-reading-delivery.md) | works |
| 6 Cost settlement | [06-cost-settlement.md](06-cost-settlement.md) | works |
| 7 Decision effect | [07-decision-effect.md](07-decision-effect.md) | works |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - not re-probed |

Findings: [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Subscription engine: `src/farmbench/engine/info-subscriptions.ts`
- Tools: `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
  (`subscribe`, `get_subscriptions`, `scout_field_visit`)
- Advice consumer: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
- Observation projection: `src/farmbench/engine/observe.ts#buildObservation`
- Design doc: `lat.md/information-programs.md#Sensors and subscriptions`
