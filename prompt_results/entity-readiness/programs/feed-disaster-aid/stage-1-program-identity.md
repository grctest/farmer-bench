# Stage 1: Program identity

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | One `claim_disaster_aid` (programs domain) and one `file_disaster_aid_documents` (logistics domain) | `src/farmbench/tools/registry/disaster-aid.ts:87`; `src/farmbench/tools/registry/logistics.ts:2159` |
| Reachable | Phase `M/A/E`; needs a state-backed filing and active event | `disaster-aid.ts:90`; `logistics.ts:2158` |
| Executed | `evaluateDisasterAid` called by the handler | `disaster-aid.ts:168-182` |
| Effective | Rates/pools are module constants and kind is whitelisted | `src/farmbench/engine/disaster-aid.ts:8`, `:23-41`, `:96-102` |
| Observable | Refusals carry specific codes and `enablingTool` | `disaster-aid.ts:190-235` |
| Settled | Receivable + gov-payment revenue at claim; cash at the scheduled due day | `disaster-aid.ts:264-280`; `transfers-night.ts:270` |
| Repeatable | Pool key and dedupe key persisted in `programsState` | `disaster-aid.ts:250-300` |

## Trace and notes

- A caller-supplied rate is not an argument at all; the rate comes from `DISASTER_AID_RATES_CENTS[kind]` (`disaster-aid.ts:499-501`).
- Pools are `DISASTER_AID_POOLS_CENTS` unless the persisted `programsState.funds.<kind>_disaster` value exists (`disaster-aid.ts:230-238`; tool `:161-165`).
- The scheduled `grant_payment` is settled by the Night transfers pass (`src/farmbench/engine/finance/transfers-night.ts:270`).

Findings: none.
