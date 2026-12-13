# Information-staleness farmer - fresh audit

Lens: stale advice and imagery are flagged before expiry, with an enabling tool
that refreshes them.

Method: source-only audit against `lat.md` (non-test docs) and the current
source tree. No app run, no dispatcher probe, no live provider: every claim is
file/symbol-verified with a live-caller chain, and runtime behavior is marked
**not re-probed** (batch rules). Persona: an AI agent on a fixed seed that lets
advice and imagery age, watches for pre-expiry alerts and follows the named
enabling tool.

Target: `prompt_results/agent-extra-readiness/information/information-staleness-farmer/`

## Verdict

The dating algebra and the pre-expiry alerts are live and correct for both
advice and imagery, and every alert names a tool that exists. One High dead end:
imagery orders are never pruned, so after twelve purchases the cap permanently
disables `order_imagery` - the exact tool the alerts tell the agent to use. A
few low metadata inconsistencies remain.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | works |
| 2 Dating primitives | [02-dating-primitives.md](02-dating-primitives.md) | works |
| 3 Expiry check | [03-expiry-check.md](03-expiry-check.md) | works |
| 4 Pre-expiry imagery alerts | [04-imagery-alerts.md](04-imagery-alerts.md) | works, refresh can be blocked |
| 5 Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) | partial - order cap |
| 6 Advice and imagery | [06-advice-and-imagery.md](06-advice-and-imagery.md) | works |
| 7 Decision effect | [07-decision-effect.md](07-decision-effect.md) | works |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - not re-probed |

Findings: [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Dating primitives: `src/farmbench/engine/info-state.ts`
- Advice alerts: `src/farmbench/engine/info-state.ts#adviceAlerts`
- Imagery: `src/farmbench/engine/imagery.ts`
- Imagery tools: `src/farmbench/tools/registry/imagery.ts`
- Alerts aggregation: `src/farmbench/engine/observe-views.ts:4404`,
  `src/farmbench/engine/observe-alerts.ts:2823-2866`
- Design docs: `lat.md/information-programs.md#Information dating`,
  `lat.md/crops.md#Precision imagery and decision support`
