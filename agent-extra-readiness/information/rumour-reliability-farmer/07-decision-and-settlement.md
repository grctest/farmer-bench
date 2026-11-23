# Stage 7 — Decision and settlement

## Question

Does acting on a rumour or flag change a work order or a settled outcome, and can the agent tell that it did?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` makes work orders the single mutation path for field/livestock operations; `lat.md/finance.md#Night settlement` and `lat.md/scoring.md#NAV and outcomes` are where outcomes settle. `lat.md/information-programs.md#Advice and rumours` frames rumours and flags as inputs to decisions, so an agent should be able to trace a trusted rumour or an acquired flag to a changed work order or settlement.

## What works

- Rumours are explicit observations that do not lie about mutating state: every item has `stateChange: false` (`info-network.ts:193`) and the probe confirmed `allStateChangeFalse: true`. An agent cannot confuse a briefing item with a completed action.
- Event attendance does change settlement-adjacent state: the fee posts a balanced ledger entry and reduces cash, and owner hours are consumed (`info-events.ts:66-79`). The probe saw exactly −6000 cents, so there is a real (negative) settled effect from attending.
- The dispatcher is transactional and records tool calls (`lat.md/tools.md#Dispatcher sessions`), so if a rumour-driven decision were made through a tool, it would be traceable in the transcript.

## What is broken or missing for an AI agent

- **No tool consumes a rumour.** Grep of all registry schemas found zero tools with a `rumour`-named argument (`rumourAsToolInput.toolsWithRumourArg: []`). A `price` rumour with confidence 0.38 cannot be passed to any `sell_spot`/`create_work_order` call as evidence; the agent must translate it into an unrelated tool argument, and the benchmark cannot tell that the rumour caused the action.
- **Staleness and confidence are inert.** `stale` is always `false` on the live path (stage 2) and `confidence` is never validated, logged or scored. No settlement path checks whether a high-confidence rumour was acted on or whether doing so improved an outcome.
- **Flags change no work order or risk rate** (stage 6). Attendance therefore changes settlement only by the fee and hours paid — the opposite of the advertised "reduces the relevant risk rate".
- **No decision-basis record exists.** `WorkOrderState` (`src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState`) has no `basis`/`rumourTag`/`flagId` field, and `lat.md/invariants.md` has no rule tying a decision to an information artifact. The agent cannot later demonstrate "I discounted the weather_claim because its band was 0.35".

## Fix

1. Add an optional `decisionBasis` to `WorkOrderState` (and to the sale/settlement record) carrying `{ kind: 'rumour'|'flag', id, confidenceAtDecision, observedDay }`, populated when a tool is called with a rumour/flag reference; add a tool argument `rumourTag`/`flagId` to the relevant decision tools so the reference is explicit rather than inferred.
2. Emit a nightly `informationDecision` evidence row comparing the rumour's claim to the realized outcome, so a trust-weighted decision can be scored separately from raw profit.
3. Wire flag effects (stage 6 fix 1) so at least one work order's cost/risk or one settlement factor is observably different when a flag is held; assert that difference in a fixed-seed probe.

## Evidence citations

`src/farmbench/engine/info-network.ts#RumourItem:181-194`, `#knowledgeFlagReduction:485`; `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState`; `src/farmbench/tools/registry/info-events.ts:66-79`; caller-chain greps for `rumour` in `src/farmbench/tools/registry` and `knowledgeFlags` in `src/` ([README.md](README.md)); probe `evidence/probe.out.json` (`rumourAsToolInput`, `eventAttendance`); `lat.md/scheduler.md#Work orders`, `lat.md/finance.md#Night settlement`, `lat.md/scoring.md#NAV and outcomes`.
