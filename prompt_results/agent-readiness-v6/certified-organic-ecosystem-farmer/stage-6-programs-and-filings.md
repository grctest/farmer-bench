# Stage 6 — Programs and filings

**Verdict:** Fully functional. Grants, acreage reports, document closure, FSA election/payment checks, stacking conflicts, disaster prerequisites and CRP rental all reach live handlers and Night callers.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Grant / acreage / closure tools | `src/farmbench/tools/registry/programs.ts#programsToolEntries:252`, `finance.ts:1280`, `programs.ts:1019` | source-verified | pass |
| FSA eligibility + payment day | `src/farmbench/engine/programs.ts#fsaEligibility:168`, `#postFsaArcPlc:1219` | source-verified | pass |
| Stacking / allocation / CRP | `programs.ts#programStackingConflict:74`, `#allocateExtendedPrograms:463`, `#crpEnrollmentEffects:513` | source-verified | pass |
| Night settlement | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:105`; `transfers-night.ts#crpRentalNight:282` | source-verified | pass |

## Complete trace

- **Exposed:** one entry per tool; result codes `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING` are stable via `tool-codes.ts#canonicalToolCode:897`.
- **Reachable:** eligibility requires filed documents, correct day and no stacking conflict; late acreage report is withheld by `postFsaArcPlc` day-137 check (documented in `lat.md/agent-readiness.md:99`, committed-artifact).
- **Executed:** handlers → engine state; Night sweeps settle grant receivables and CRP rental in fixed order.
- **Effective:** payments/receivables derive from catalog/state; negative paths (conflict, missing document) reject without posting.
- **Observable/recoverable:** obligations and deadlines are published via observation; rejections name the enabling tool.
- **Settled/durable:** one-time settlement; invariants and snapshots survive the year boundary.
- **Repeatable/economical:** a second filing cycle works; FSA income is not assumed in the profit verdict.
- No open finding in this stage.
