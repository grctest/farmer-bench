# Stage 1: Program identity

Verdict: **Pass** · Evidence class: **source-verified**

Question: does `feed_disaster` load with its rate, pool and document list from an authoritative definition, and is a caller-supplied rate rejected?

## Evidence matrix

| Gate | Status | Evidence | Symbol | Evidence class |
|---|---|---|---|---|
| Exposed | Pass | Exactly one `feed_disaster` definition and one claim tool; filing tool is single-registered; no shadow registration | `src/farmbench/tools/registry/programs.ts#DISASTER_PROGRAMS.feed_disaster` (`:96-108`); `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` (`:81-335`); `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (`:2170`); `TOOL_BY_NAME` duplicate guard `src/farmbench/tools/registry.ts:908-914` | source-verified |
| Reachable | Pass | `claim_disaster_aid` is domain `programs`, phase `M/A/E`, no prerequisite that hides it; `get_disaster_aid_status` phase `*` | `disaster-aid.ts:85-88`; `quotes.ts:915-919`; `registry.ts#availableToolsForState` (`:1054-1074`) | source-verified |
| Executed | Pass | `apply_grant` refuses to pay `feed_disaster` on request and redirects to the event-linked claim; the claim evaluates through `evaluateDisasterAid` | `programs.ts:545-561`; `disaster-aid.ts:166-180` | source-verified |
| Effective | Pass | Rate/pool single-sourced from constants; the definition also references those constants; no caller rate argument exists | `disaster-aid.ts#DISASTER_AID_RATES_CENTS` (`:23-28`), `#DISASTER_AID_POOLS_CENTS` (`:36-41`), `#DISASTER_AID_MAX_RATE_CENTS` (`:31-33`); `programs.ts:103-104` | source-verified |
| Observable | Pass | Refusals carry specific codes and enabling tools; read tool publishes `poolRemainingCents`, `requiredDocuments`, `maxAcres`, `enablingTool` | `disaster-aid.ts:95-99`, `:121-135`; `quotes.ts:926-942` | source-verified |
| Settled | Pass | Claim posts receivable/gov-payment and schedules one `grant_payment`; Night converts it to cash | `disaster-aid.ts:257-273`, `:295-307`; `transfers-night.ts#grantReceiptsNight` (`:260-304`) | source-verified |
| Repeatable | Pass | Dedupe and recovery keys are persisted in `programsState`; pool written back once per claim | `disaster-aid.ts:248-256`, `:281-293` | source-verified |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `apply_grant(programId=feed_disaster)` | `programsToolEntries` handler | none — returns `UNSUPPORTED` + `enablingTool: claim_disaster_aid` | n/a | `get_programs` does not list feed as a payable label | none | `src/farmbench/tools/registry/programs.ts:545-561` | source-verified |
| `claim_disaster_aid(kind=feed, …)` | `disasterAidToolEntries` `invoke` | ledger + `programsState.funds.feed_disaster`, `applications`, `scheduled` | `grantReceiptsNight` | `get_disaster_aid_status`, observation `disaster` view | debit `receivables` / credit `gov_payments` | `src/farmbench/tools/registry/disaster-aid.ts:85-335`; `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (`:379-548`) | source-verified |
| `file_disaster_aid_documents` | logistics handler | `extendedSystems.aidFilings` | n/a | `get_disaster_aid_status` | none | `src/farmbench/tools/registry/logistics.ts:2167-2257` | source-verified |
| `close_program_documents(programId=feed_disaster)` | programs handler | `program_docs_closed:` marker | n/a | `get_programs` | none | `src/farmbench/tools/registry/programs.ts:1852-1866` | source-verified |

## Trace and notes

- The authoritative program object is `DISASTER_PROGRAMS.feed_disaster` (`programs.ts:96-108`): `kind: 'disaster'`, `deadlineDay: 336`, `paymentLagDays: 45`, `requiredDocuments: ['feed_inventory','loss_evidence']`, `conflictsWith: []`, `poolCents: DISASTER_AID_POOLS_CENTS.feed`, `rateCentsPerAcre: DISASTER_AID_RATES_CENTS.feed`. It therefore reads the same rate/pool constants the live claim uses; there is no second hardcoded feed rate or pool in source (**source-verified**; the only other `3_000_000` in `programs.ts:165` is the unrelated CSP pool).
- A caller-supplied rate is not an argument of either tool. `claim_disaster_aid` derives the amount solely from `DISASTER_AID_RATES_CENTS[input.kind]` (`disaster-aid.ts:518`) and the pool from `DISASTER_AID_POOLS_CENTS[kind]` (`disaster-aid.ts:254`, tool `:161-163`). Any stray key is outside the generated schema and ignored by the handler.
- `close_program_documents` resolves a known `programId` to `DISASTER_PROGRAMS[programId]` and **ignores** caller-supplied `requiredDocuments` when the definition exists (`programs.ts:1852-1866`), so the document list is authoritative too.
- `apply_grant` explicitly redirects `feed_disaster`/`grazing_disaster` to `claim_disaster_aid` instead of paying a grant application (`programs.ts:545-561`) — the "catalogue label that pays on request" concern is closed.
- Registry plumbing verified: `TOOL_REGISTRY` is assembled once and sorted (`registry.ts:844-905`), `TOOL_BY_NAME` throws on duplicate name (`:908-914`), `providerVisibleTools` filters admitted tools (`:968-970`), `exportToolSchemas` projects from that set (`:1157-1171`), `normalizeToolArgKeys` is applied before `validateToolArgs` in `invokeTool` (`dispatcher.ts:1361-1362`; `registry-types.ts:354`), and neither disaster-aid tool declares a `prerequisite` that would hide it.
- Caveat (**source-verified**, not a formal finding): the definition's `deadlineDay` and `paymentLagDays` are not consumed on the live claim path — `claim_disaster_aid` enforces the 30-day notice window and `DISASTER_AID_LAG_DAYS` instead. The published terms are therefore partly advisory metadata, although the actual lag constant is authoritative.
- No finding at this stage. Prior F-era concerns about rate/pool duplication are resolved (see `findings-and-fixes.md` → **Resolved since prior audit**).
