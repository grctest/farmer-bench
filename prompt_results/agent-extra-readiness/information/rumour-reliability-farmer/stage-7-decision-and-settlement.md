# Stage 7 — Decision and settlement

Does acting on a rumour or flag change a work order or a settled outcome?

## Evidence matrix

| Path | Changes a decision? | Evidence |
| --- | --- | --- |
| Rumour → agent chooses a market/sale action | Indirectly (agent judgement only) | rumours are observations (`info-network.ts:202`), no tool consumes a rumour id |
| Flag → advice fidelity → errorBand/noise | Yes | `info-advice.ts:558-567,596-601` |
| Flag → work order risk | No | no work-order caller of `adjustedRiskRate` |
| Event fee → cash | Yes | `info-events.ts:66-70` |

## Trace

- Tool/schema: no tool accepts a rumour id or flag id except `attend_event`.
- Handler: `get_advice` consumes flags; nothing consumes rumours.
- Engine mutation: flags only affect the advice observation.
- Scheduler/Night caller: none.
- Ledger/NAV: event fee is a cash debit; no rumour-driven ledger path.
- Source symbol: `src/farmbench/engine/info-network.ts#seededBriefingRumours`.
- Evidence class: source-verified.

Verdict: Partially functional. A flag can change an advice read but not a work order; rumours can only inform the agent's own choice.
