# Program identity

## Scope

`grazing_disaster` loads with its own rate and pool, distinct from feed aid; a
caller-supplied amount is rejected.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool (filing) | `file_disaster_aid_documents`, order 54.5, domain `logistics`, phase `M/A/E`; writes `extendedSystems.aidFilings` | `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (2304–2388) | source-verified |
| Public tool (claim) | `claim_disaster_aid`, order 59.95, domain `programs`, phase `M/A/E`; `kind` ∈ `DISASTER_AID_KINDS` | `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` (87–95) | source-verified |
| Public tool (read) | `get_disaster_aid_status`, read-only, phase `*` | `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus` (950–980) | source-verified |
| Handler (claim) | reads `kind`, `eventId`, `fieldId`, `lossDay`, `acres`, `filedDocuments`; never reads a rate or amount | `src/farmbench/tools/registry/disaster-aid.ts` (96–335) | source-verified |
| Rate authority | `{ feed: 12000, grazing: 6000 }` | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS` (23–29) | source-verified |
| Ceiling authority | `max(rates) = 12000` (shared per-event ceiling) | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_MAX_RATE_CENTS` (31–33) | source-verified |
| Pool authority | `{ feed: 3000000, grazing: 1500000 }` | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_POOLS_CENTS` (36–41) | source-verified |
| Notice / lag authority | 30 days / 45 days | `src/farmbench/engine/disaster-aid.ts` (44, 54) | source-verified |
| Document authority | `[feed_inventory, pasture_records, loss_evidence]` | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_DOCUMENT_IDS` (47–52) | source-verified |
| Program metadata | `DISASTER_PROGRAMS.grazing_disaster` references `DISASTER_AID_POOLS_CENTS.grazing` and `DISASTER_AID_RATES_CENTS.grazing` | `src/farmbench/tools/registry/programs.ts#DISASTER_PROGRAMS` (108–121) | source-verified |
| Shadow path | `apply_grant` returns `UNSUPPORTED` for `grazing_disaster`, redirecting to `claim_disaster_aid` | `src/farmbench/tools/registry/programs.ts` (545–561) | source-verified |
| Mutation | ledger post + `programsState.applications` (`grazing_disaster`, dedupe key) + `programsState.funds` + `scheduled` | `src/farmbench/tools/registry/disaster-aid.ts` (260–311) | source-verified |
| Night caller | `grantReceiptsNight` settles due `grant_payment` rows once per year | `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` (290–356); called from `finance-system.ts` (172) | source-verified |
| Observation | `disasterAidStatus` (per-kind pool/required documents); `disasterRecoveryView.aid` | `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` (297–372); `src/farmbench/engine/disaster-recovery-view.ts#disasterRecoveryView` (198–418, aid slice 321–335) | source-verified |
| Ledger effect | claim: debit `receivables` / credit `gov_payments`; settlement: debit `cash` / credit `receivables` | `src/farmbench/tools/registry/disaster-aid.ts` (260–276); `transfers-night.ts` (316–330) | source-verified |

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| One live payment program authority for grazing | **Partial** — `claim_disaster_aid kind=grazing` is the only payer; `DISASTER_PROGRAMS.grazing_disaster` is a second metadata record used only by `close_program_documents` (GD-09) | source-verified |
| Grazing rate is its own constant | **Pass** — `DISASTER_AID_RATES_CENTS.grazing = 6000`, distinct from feed `12000`; `evaluateDisasterAid` computes `round(acres × rate[kind])` (542–544) | source-verified |
| Grazing pool is its own constant | **Pass** — `DISASTER_AID_POOLS_CENTS.grazing = 1500000`; handler reads `funds['grazing_disaster'] ?? 1500000` (163–166) | source-verified |
| Caller-supplied amount/rate rejected | **Partial** — handler never reads `amount`/`rate`/`paymentCents`; `claim_disaster_aid`'s closed schema (`additionalProperties: false`, fallback keys exclude `amount`) causes the runner to refuse an unknown key, but a direct handler invocation would silently ignore it (GD-11) | source-verified |
| Feed and grazing remain separate programs | **Pass** — separate `kind`, rate, pool; common application string `grazing_disaster` vs `feed_disaster` | source-verified |

## Outcome

**Pass with two Low findings (GD-09, GD-11).** Grazing has a distinct rate, a distinct
1,500,000-cent pool, and a single live payment handler. The residual risks are the
duplicated `DISASTER_PROGRAMS` metadata record (rate/pool re-exported, lag literal 45)
and the fact that caller amount/rate keys are ignored rather than explicitly refused
inside the handler.

