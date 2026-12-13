# Stage 4 - Worst time to engage and lag consequences

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| `advanceConsultationNight` advances the clock | Night finance composer with the completed clock | source-verified: `src/farmbench/engine/finance-system.ts:143-200` |
| No backdating | requested year/day from `clock`, never arguments | source-verified: `src/farmbench/engine/consultation.ts:415-450` |
| No caller-supplied ready day | no such schema argument | source-verified: `src/farmbench/tools/registry/consultation.ts:50-140` |
| Phase lock | M/A/E | source-verified: `tools/registry/consultation.ts:39-48` |
| One-night lag can still miss a same-day decision | the reply arrives at Night after the request day | source-verified: `consultation.ts:415-418,527-545` |
| Year-boundary consequence | request near day 365 is refused if the reply crosses the year | source-verified: `consultation.ts:419-433` |
| Too-early staleness | 90-day expiry checked by the payroll block | source-verified: `consultation.ts:105-107,1230-1245` |
