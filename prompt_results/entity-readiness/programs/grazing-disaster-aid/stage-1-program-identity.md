# Stage 1: Program identity

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `claim_disaster_aid` whitelists `kind` to `feed`/`grazing` | `src/farmbench/tools/registry/disaster-aid.ts:95-102` |
| Reachable | Phase `M/A/E`; filing plus active event required | `disaster-aid.ts:90`, `:123-137` |
| Executed | `evaluateDisasterAid` receives `kind: 'grazing'` | `disaster-aid.ts:168-182` |
| Effective | Rate 6,000c/acre, pool 1,500,000c, separate from feed | `src/farmbench/engine/disaster-aid.ts:23-41` |
| Observable | Pool remaining and rate are returned/derived | `disaster-aid.ts:317-335` |
| Settled | Receivable at claim; cash through `grant_payment` | `disaster-aid.ts:264-280`; `transfers-night.ts:270` |
| Repeatable | Pool key `grazing_disaster` is distinct from `feed_disaster` | `disaster-aid.ts:161-165` |

## Trace and notes

- The grazing rate and pool are distinct constants; a caller cannot pass an amount or rate.
- Both kinds share one event allowlist and one filing record (keyed only by event/year), which stage 2 examines.

Findings: none.
