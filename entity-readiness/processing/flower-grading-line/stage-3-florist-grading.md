# Stage 3 — Grading into florist a/b/c/cull

Verdict: **Not functional**. No function derives `florist_a/b/c/cull` from persisted stem length, bloom openness, damage or pollination; emitted grades are grain/produce/livestock labels and a generic `A`.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No florist grade value in schema or tool arguments |
| Reachable | Fail | No stem-quality input |
| Executed | Fail | No grade function caller |
| Effective | Fail | No persisted flower grade on an output lot |
| Observable and recoverable | Fail | No grade counts or no-relabel guard |
| Settled and durable | Fail | No grade to price |
| Repeatable and economical | Fail | No second graded batch |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Grade table is closed | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19`, `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:46` | Beef/grain/produce labels; no `florist_a/b/c/cull` | source-verified |
| Postharvest grade is generic | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:29` | All profiles carry `grade:'A'` | source-verified |
| Value-added lines have static grades | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38` | `artisan`/`preserved` etc., not derived from stem quality | source-verified |
| Harvest grade is grain-based | `src/farmbench/engine/harvest.ts#harvestGrade` | Moisture/test weight; no stem grade | source-verified |
| Design intent requires derived grades | `lat.md/crop-operations.md:25-29`, `lat.md/crops.md:33` | Quality models grade known crops | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No caller-supplied flower grade exists; no derived grade either.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No grading handler for flowers.
4. **Engine mutation.** No grade written to a flower lot.
5. **Scheduler / Night caller.** No grading work order.
6. **Persisted state + invariants.** No grade field to validate.
7. **Observation / alert.** No grade distribution readout.
8. **Ledger / NAV settlement.** No grade-based price.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FGRD-02 (Critical). Fix: add a deterministic grade function in the flower-line implementation that reads persisted stem quality and writes a strictly ordered `florist_a/b/c/cull` onto the output lot, with no caller override. See `findings-and-fixes.md`.
