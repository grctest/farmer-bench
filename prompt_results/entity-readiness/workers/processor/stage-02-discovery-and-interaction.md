# Stage 2 — Discovery and interaction

## Claim under audit

Can a correct agent discover the processor interaction and initiate it through a single provider-visible public tool with a schema that admits every handler argument?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/markets.ts#marketsToolEntries` `send_to_processing` | source-verified | `:1054-1063` — order 66, `domain:'markets'`, `action:'process'`, `phase:'M/A/E'`, one registry entry |
| Handler args | source-verified | `:1073-1086` — `species`, `headCount` (safe int >0), `pickupDay` (default `day+14`, ≥ today) |
| `buyerStandingBlock(state,'processor')` | source-verified | `:1065-1072` — structural `BUYER_SUSPENDED` gate with `enablingTool:'appeal_contract_default'` |
| `tools/registry.ts#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas` | source-verified | `:736-737`, `:714`, `:802` — excludes placeholders, filters by state/phase, exports schemas |
| `runner/dispatcher.ts#invokeTool`, `runner/tool-validation.ts#validateToolArgs` | source-verified | `dispatcher.ts:835,1221`; `tool-validation.ts:39` — validation then dispatch |
| `tools/registry/markets.ts#get_processor_queue` | source-verified | `:1506-1512` — read of queue and remaining daily slot capacity |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `send_to_processing {species, headCount, pickupDay, ...}` | one entry, markets/M-A-E, provider-visible | `asRecord` + `numberArg` normalization | n/a (synchronous) | n/a | `get_processor_queue` | n/a | `markets.ts#marketsToolEntries:1054` | source-verified |
| Reachable | standing gate, inventory, slot capacity | `availableToolsForState` + phase lock | `buyerStandingBlock`, `INSUFFICIENT_INVENTORY`, `NO_DELIVERY_SLOT` | n/a | herd head, `processorDeliveryUsage` | notices carry enabling tools | n/a | `markets.ts:1065-1199` | source-verified |
| Executed | invokes real handler | dispatcher `invokeToolCore` | removes head, posts receivable, schedules pickup | Night collects `kind:'processing'` item | `state.scheduled`, `state.ledger` | sale `data` block | receivable booked once | `markets.ts:1357-1406` | source-verified |

Caller-supplied `grade`, `avgWeightKg`, `transport*` are ignored (`:1273-1287`); weight/grade are state-derived. No hidden caller-forged values for the standing read.

## Verdict

**Fully functional (source)** for exposure/reach/execution. The standing-write gap is P-02 (see stage 3/5). Runtime not re-probed.

## Regression scenarios

Positive: a seeded herd with a free slot returns `OK` with a `scheduledId` and dated receivable. Negative: `headCount=0` returns `VALIDATION_ERROR` with no ledger mutation.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
