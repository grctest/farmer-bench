# Stage 5 — Cold chain (Fully functional)

Tank warming/cooling, dump share, notices, paid recovery and Night emergency effects are live in the tick.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_dairy action=cool_tank|service_cooler` registered |
| Executed | Pass | source-verified | `dairyTankTick:343`, `nextTankTempC:115`, `tankDumpShare:317`, `tankDumpNotice:375` (`dairy-operations.ts`), `advanceHerdForTick` |
| Effective | Pass | source-verified | paid actions restore persisted `herd.tankTempC`; dump share reduces realized milk |

## Trace

`nextTankTempC` models per-tick warming; `tankDumpShare` converts temp to lost fraction; `milkAndBlock` blocks collection on temperature/withdrawal/antibiotic screens. Paid cooling/service actions write persisted tank truth, so recovery is real. The parity defect is at sale (stage 6), not in the cold-chain physics.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Cold-chain physics live | source-verified | `dairy-operations.ts:115,317,343,375` |
| Recovery writes persisted truth | source-verified | `manage_dairy` cool/service handlers |

No open finding at this stage. No runtime probe.
