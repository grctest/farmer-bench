# Stage 9 — Operating cost and labour (flower cooler)

**Intent.** Energy/handling labour post through `postLedgerEntry` from persisted state, recur on live ticks, and enter net margin.

| Gate | Current source | Result |
|---|---|---|
| Ledger | `holdFlowers` posts no ledger entry; no cooler energy/labour posting exists | Fail (F-C4) |
| Recurrence | no nightly cooler operating charge | Fail (F-C4) |
| Scoring | `scoreFarmRun` has no cooler operating-cost line | Fail (F-C4) |
| Anti-forgery | no free-cooling label accepted (no cooler action at all) | Fail (F-C4) |

**Evidence matrix:** holdFlowers no ledger [source-verified F-C4]; no nightly charge [source-verified F-C4]; scoring absence [source-verified F-C4].

**Findings:** F-C4 (High). **Regression:** + (post-fix) Night holding posts published energy cost once; - repeated Night/no hold posts nothing.
