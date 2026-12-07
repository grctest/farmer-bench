# Gate 10 — Repeatable and economical

## Trace tuple

| Element | Summary | Source symbol | Evidence |
|---|---|---|---|
| Second lactation/year | calving resets lactation/SCC; dry-off at 305 | `livestock-tick.ts:1012-1017`, `shouldDryOff` (`dairy-operations.ts:1000`) | source-verified |
| Guard safety | bounded shares, integer quantity/cash | `tankDumpShare` (`dairy-operations.ts:499`), `livestock-tick.ts:632-659` | source-verified |
| Support cost | crew wages, cooler service, vet, feed separate from milk revenue | `care.ts:136-143`, `dairy-operations.ts:294` | source-verified |
| Failure isolation | no individual table → aggregate path | `livestock-tick.ts:1865` | source-verified |

## Verdict

Not verifiable end-to-end. Bounded and defensive from source, but no 365-day run was executed, so a second lactation/year reaching terminal state without harness faults is asserted from structure only.
