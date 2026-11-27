# Stage 9 — Operating cost and labour


**Verdict: Not functional (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `hold_flowers` posts no ledger entry | source-verified | tools/registry/storage.ts:1093-1129 (no `postLedgerEntry`) |
| No cooler energy/labour constant exists | source-verified | no cooler profile in `STRUCTURE_BUILD_SPECS` or grainHandling profiles |

## Trace

`holdFlowers` only writes `storageQuality`; it posts no utilities/energy or handling-labour expense and charges no recurring Night cost. `scoreFarmRun`/`computeNav` therefore have no cooler operating cost to include. There is no caller-supplied free-cooling label to forge because there is no cooling cost at all (**F-C4**).
