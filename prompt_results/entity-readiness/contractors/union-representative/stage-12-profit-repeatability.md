# Stage 12 - Profit and repeatability

Verdict: **Not established** (no seeded run).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fixed-seed reconciliation of the 5,000c cost | not performed: no run allowed; no probe authorised | runtime-probed: none |
| Value of correct wage/condition advice | the advice only blocks or permits payroll; no wage change is attributed to it (UN-02) | source-verified: `src/farmbench/engine/consultation.ts:1176-1247` |
| Second engagement works | per-specialist cap resets yearly; global cap does not; latest advice replaces the previous | source-verified: `consultation.ts:95-101,388-398,1176-1213` |
| Fresh 1-day lag | applied per request | source-verified: `consultation.ts:415-418` |
| Economic inference avoided | no scripted reference or single seed used | source-verified: n/a |
