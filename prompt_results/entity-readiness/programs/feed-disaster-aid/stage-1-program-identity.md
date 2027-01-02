# Stage 1 — Program identity

## Scope

`feed_disaster` loads with its rate, pool and document list from the authoritative
definition; a caller-supplied rate is rejected.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool (claim) | `claim_disaster_aid`, order 59.95, domain `programs`, phase `M/A/E` | `tools/registry/disaster-aid.ts#disasterAidToolEntries` (88–92) | source-verified |
| Public tool (filing) | `file_disaster_aid_documents`, order 54.5, domain `logistics` | `tools/registry/logistics.ts` (2301–2310) | source-verified |
| Public tool (read) | `get_disaster_aid_status`, read-only, phase `*` | `tools/registry/quotes.ts` (953–978) | source-verified |
| Handler | `claim_disaster_aid` handler reads `kind`, `eventId`, `fieldId`, `lossDay`, `acres`, `filedDocuments`, never a rate | `tools/registry/disaster-aid.ts` (94–335) | source-verified |
| Rate authority | `DISASTER_AID_RATES_CENTS = { feed: 12000, grazing: 6000 }` | `engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS` (23–29) | source-verified |
| Ceiling authority | `DISASTER_AID_MAX_RATE_CENTS = max(rates) = 12000` | `engine/disaster-aid.ts#DISASTER_AID_MAX_RATE_CENTS` (31–33) | source-verified |
| Pool authority | `DISASTER_AID_POOLS_CENTS = { feed: 3000000, grazing: 1500000 }` | `engine/disaster-aid.ts#DISASTER_AID_POOLS_CENTS` (36–41) | source-verified |
| Notice / lag authority | `DISASTER_AID_NOTICE_DAYS = 30`, `DISASTER_AID_LAG_DAYS = 45` | `engine/disaster-aid.ts` (44, 54) | source-verified |
| Document authority | `DISASTER_AID_DOCUMENT_IDS = [feed_inventory, pasture_records, loss_evidence]` | `engine/disaster-aid.ts` (47–52) | source-verified |
| Program definition | `DISASTER_PROGRAMS.feed_disaster` (rate/pool reference the engine constants) | `tools/registry/programs.ts#DISASTER_PROGRAMS` (95–106) | source-verified |
| Shadow path | `apply_grant('feed_disaster')` returns `UNSUPPORTED` → `enablingTool: claim_disaster_aid` | `tools/registry/programs.ts` (547–558) | source-verified |
| Mutation | ledger post + `programsState` + `scheduled` | `tools/registry/disaster-aid.ts` (260–310) | source-verified |
| Night caller | `grantReceiptsNight` | `engine/finance/transfers-night.ts#grantReceiptsNight` (290–356) | source-verified |
| Observation | `get_disaster_aid_status` → `disasterAidStatus`; observation `disaster` slice | `engine/disaster-aid.ts#disasterAidStatus` (297); `engine/observe-views.ts` (3107) | source-verified |
| Ledger effect | debit `receivables` / credit `gov_payments` at claim; debit `cash` / credit `receivables` on due day | `tools/registry/disaster-aid.ts` (264–274); `transfers-night.ts` (316–330) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Exactly one live payment/filing program authority | **Partial** — one payment path (`claim_disaster_aid`), but `DISASTER_PROGRAMS.feed_disaster` is a second metadata record used by `close_program_documents` | source-verified |
| Rate comes from the constant, not the caller | **Pass** — handler has no rate read; `evaluateDisasterAid` prices `acres × DISASTER_AID_RATES_CENTS[kind]` | source-verified |
| Pool comes from the constant, not the caller | **Pass** — pool read from `funds['<kind>_disaster'] ?? DISASTER_AID_POOLS_CENTS[aidKind]` | source-verified |
| Document list comes from the definition | **Pass** — `REQUIRED_AID_DOCUMENTS` / `aidRequiredDocuments(kind)` | source-verified |
| Caller-supplied `rate` rejected | **Partial** — `rate` is not in the generated tool schema, but it is in the closed validation vocabulary (`ALL_TOOL_ARG_KEYS`); it passes Ajv and is silently ignored, not echoed/rejected | source-verified |
| `feed_disaster` shadow registration exists | **Pass (none)** — `apply_grant` redirects to `claim_disaster_aid` before the extended-program branch | source-verified |

## Outcome

**Pass with two Low findings (FD-07, FD-09).** The authoritative constants drive
pricing and pools, and the generic `apply_grant` path cannot pay `feed_disaster`.
Residual risk is the duplicated metadata in `DISASTER_PROGRAMS` and the fact that an
unknown `rate` key is knowingly ignored rather than rejected.


## Post-remediation status

FD-07 and FD-09 are implemented and verified; see findings-and-fixes.md implementation status.
