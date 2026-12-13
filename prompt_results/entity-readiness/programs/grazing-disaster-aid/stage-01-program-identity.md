# Stage 1 - Program identity (`grazing_disaster`)

Whether `grazing_disaster` loads with its own rate and pool, distinct from feed
aid, and whether a caller-supplied amount is rejected. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Program definition | `grazing_disaster`: deadline 336, lag 45, documents `pasture_records` + `loss_evidence`, pool `DISASTER_AID_POOLS_CENTS.grazing`, rate `DISASTER_AID_RATES_CENTS.grazing` | `src/farmbench/tools/registry/programs.ts:107-119` | source-verified |
| Rate | grazing 6,000c/acre (feed 12,000) | `disaster-aid.ts#DISASTER_AID_RATES_CENTS` (`:22-27`) | source-verified |
| Pool | grazing 1,500,000c (feed 3,000,000) | `disaster-aid.ts#DISASTER_AID_POOLS_CENTS` (`:35-40`) | source-verified |
| Documents | `pasture_records`, `loss_evidence` for grazing | `disaster-aid.ts#aidRequiredDocuments` (`:223-228`) | source-verified |
| Pool key | `funds['grazing_disaster']` | `registry/disaster-aid.ts:161-165` | source-verified |
| Caller-supplied amount | no amount or rate argument is read; payment is `acres x rate` capped | `disaster-aid.ts:500-507` | source-verified |
| `apply_grant` grazing authority | redirects to `claim_disaster_aid` | `registry/programs.ts:542-558` | source-verified |
| Other writers of `funds['grazing_disaster']` | none outside the claim tool | source search | source-verified |

## Trace

The grazing definition carries its own rate, pool and document list, and the claim path reads the grazing entries from the shared tables. The pool is stored under `grazing_disaster`, independent of `feed_disaster`, so one program's payouts cannot drain the other.

`apply_grant` with `program_id: grazing_disaster` returns `UNSUPPORTED` with `enablingTool: claim_disaster_aid`; the old second authority named in GD-01 is closed in current source.

No caller can pass a rate or amount; the handler computes from acres and the kind rate.

## Gate classification

- **Exposed: pass** - one definition and one claim path.
- **Effective: pass** - grazing-specific constants are live.
