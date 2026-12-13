# Stage 1 - Program identity (`feed_disaster`)

Whether `feed_disaster` loads with its rate, pool and document list from the authoritative definition and whether a caller-supplied rate is rejected.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Program definition | `feed_disaster`: kind `disaster`, deadline 336, lag 45, documents `feed_inventory` + `loss_evidence`, pool `DISASTER_AID_POOLS_CENTS.feed`, rate `DISASTER_AID_RATES_CENTS.feed` | `src/farmbench/tools/registry/programs.ts:94-106` | source-verified |
| Rate authority | 12,000c/acre | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS` (`:22-27`) | source-verified |
| Pool authority | 3,000,000c | `disaster-aid.ts#DISASTER_AID_POOLS_CENTS` (`:35-40`) | source-verified |
| Document authority | `feed_inventory`, `pasture_records`, `loss_evidence` | `disaster-aid.ts#DISASTER_AID_DOCUMENT_IDS` (`:46-50`), `#REQUIRED_AID_DOCUMENTS` (`:56-58`) | source-verified |
| Public tools | `file_disaster_aid_documents` (logistics), `claim_disaster_aid` (programs), `get_disaster_aid_status` (observe) | `registry/logistics.ts:2148-2246`; `registry/disaster-aid.ts:83-342`; `registry/quotes.ts:912-950` | source-verified |
| Registration | one entry each; duplicate names rejected | `registry.ts:855` | source-verified |
| Caller-supplied rate | no rate argument is read; the claim computes `acres * DISASTER_AID_RATES_CENTS[kind]` | `disaster-aid.ts:500-507`; `registry/disaster-aid.ts:168-182` | source-verified |
| `apply_grant` feed authority | redirects to `claim_disaster_aid` with `UNSUPPORTED` | `registry/programs.ts:542-558` | source-verified |
| Other writers of `funds['feed_disaster']` | none outside the claim tool | source search | source-verified |

## Trace

The definition in `registry/programs.ts` and the engine constants agree: the program is a `disaster` extended program whose rate and pool come from the same tables the claim path uses, and whose document list is the semantic aid document set. The definition itself is now only consumed by `close_program_documents`; payments flow through `claim_disaster_aid`, not through `apply_grant`.

The old second authority is closed: `apply_grant` with `programId: feed_disaster` returns `UNSUPPORTED` and names `claim_disaster_aid` (FD-01 of the prior audit is resolved in current source). No tool reads a caller rate; the rate is applied inside `evaluateDisasterAid`.

## Gate classification

- **Exposed: pass** - one definition, one claim tool, one filing tool, one status tool.
- **Effective: pass** - rates, pools and documents are authoritative constants.
