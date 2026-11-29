# Stage 3 — Changeover

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `manage_sprayer action=clean`; `field-work.ts#spray_field` | one entry each, M/A/E | source-verified |
| Reachable | `machineId`, `uncleanOverride` admitted | priced override explicit | source-verified |
| Executed | `sprayer-hygiene.ts#changeoverReason:226`, `#cleanSprayer:341` | residue cleared | source-verified |
| Effective | `UNCLEANED_CHANGEOVER`, contamination debit keyed by machine | debit never written by live path | source-verified |
| Observable | rejection codes specific, non-destructive | source-verified |
| Settled | fixed cleanout cost once | source-verified |
| Repeatable | retries after cleaning work | source-verified |

## Complete trace

Incompatible residue detection, fixed cleanout cost, cash gate and residue clearing are live. `recordContamination` is called without `machineId` (`crop-operations.ts:989-994`), so `contaminationByMachine` is never written and a cleanout cannot clear its own machine debit (**M-36-3, Medium**). `mismatchOverride`-style acknowledgement is explicit.
