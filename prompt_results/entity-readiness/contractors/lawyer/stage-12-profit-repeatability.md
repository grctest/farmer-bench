# Stage 12 - Profit and repeatability

Verdict: **Not established** (no seeded run).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fixed-seed reconciliation of the 30,000c cost | not performed: no run allowed; no probe authorised | runtime-probed: none |
| Value of a correctly reviewed contract | can unblock a gated sale or hold a risky one; the sale gate consumes the verdict | source-verified: `src/farmbench/engine/consultation.ts:1284-1306`; `src/farmbench/tools/registry/markets.ts:180-185` |
| Second engagement works | per-specialist cap resets yearly; the global cap does not; a fresh review replaces the latest | source-verified: `consultation.ts:95-101,388-398,1250-1276` |
| Fresh 6-day lag | applied per request | source-verified: `consultation.ts:415-418` |
| New terms reflected | each reply's confidence/verdict is derived at reply time from the brief and draw, not from contract content | source-verified: `consultation.ts:555-637` |
| Economic inference avoided | no scripted reference or single seed is used | source-verified: n/a |

## Notes

- The review is generic advice about the brief, not an analysis of a specific contract's terms, so the value of a second engagement is not tied to new terms beyond the brief text.
