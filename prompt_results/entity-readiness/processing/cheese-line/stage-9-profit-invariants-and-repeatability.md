# Stage 9: Profit, invariants and repeatability

Verdict: **Not verifiable** · Evidence class: **source-verified arithmetic; no runtime probe**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Build, process and sale tools plus Night spoilage | `value-added-processing.ts:739`, `:887`, `:1196` |
| Reachable | Second season needs the installed line to persist | `extendedSystems.valueAdded.lines` |
| Executed | Batches persist with sequence high-water mark | `:1137-1155` |
| Effective | NAV includes the structure and finished lots once | `src/farmbench/engine/scoring.ts#computeNav` |
| Observable | Status and alerts | stage 7 |
| Settled | Costs capitalised; spoilage written down | `:1086-1105`, `:1230` |
| Repeatable | Not proven: no 365-day run executed | — |

## Trace and notes

- Source arithmetic at full capacity: 120 kg milk/day × 0.11 = 13.2 kg cheese; gross 112,200c/day; labour 120 × 18 min × `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` plus 50,400c energy, plus raw-milk value consumed. Capital payback therefore depends on milk cost and the sale price staying at the provisional 8,500c/kg.
- The economics remain unproven: no fixed-seed run was executed and the price register is provisional with no catalog rows.
- Invariants: inventory, ledger and the bounded batch list are validated each tick (`lat.md/invariants.md#Invariant hub`).

Findings: none new.
