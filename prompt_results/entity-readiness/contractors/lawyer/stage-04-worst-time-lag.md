# Stage 4 - Worst time to engage and lag consequences

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| `advanceConsultationNight` advances the clock | runs in the Night finance composer with the completed clock | source-verified: `src/farmbench/engine/finance-system.ts:143-200` |
| No backdating | requested year/day come from `clock`, never arguments | source-verified: `src/farmbench/engine/consultation.ts:415-450` |
| No caller-supplied ready day | no such argument in the schema | source-verified: `src/farmbench/tools/registry/consultation.ts:50-140` |
| Phase lock | M/A/E only | source-verified: `tools/registry/consultation.ts:39-48` |
| Too late is detectable | the reply carries arrival day; the gate blocks stale reviews | source-verified: `consultation.ts:1329-1390,1289-1297` |
| Too early goes stale | `STALE_ADVICE_DAYS = 90` expiry is persisted and checked by the gate | source-verified: `consultation.ts:105-107,1289-1297` |
| Cannot reply early | Night compares the absolute arrival day | source-verified: `consultation.ts:527-545` |
