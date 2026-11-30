# Stage 6 — Programs and filings

**Verdict:** Fully functional. Grants, acreage reports, document closure, FSA election/payment checks, stacking conflicts, disaster prerequisites and CRP rental reach live handlers and Night callers.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Grant / acreage / closure tools | `src/farmbench/tools/registry/programs.ts#programsToolEntries`; `finance.ts` | source-verified | pass |
| FSA eligibility + payment day | `src/farmbench/engine/programs.ts#fsaEligibility`, `#postFsaArcPlc` | source-verified | pass |
| Stacking / allocation / CRP | `programs.ts#programStackingConflict`, `#allocateExtendedPrograms`, `#crpEnrollmentEffects` | source-verified | pass |
| Night settlement | `engine/finance/lending-night.ts#settlementSweepsNight`; `finance/transfers-night.ts#crpRentalNight` | source-verified | pass |

## Complete trace

- **Exposed:** one entry per tool; result codes `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING` stable via `tool-codes.ts#canonicalToolCode`.
- **Reachable:** eligibility requires filed documents, correct day and no stacking conflict; late acreage report withheld by the state-derived day-137 check.
- **Executed:** handlers → engine state; Night sweeps settle grant receivables and CRP rental in fixed order.
- **Effective:** payments/receivables derive from catalog/state; negative paths reject without posting.
- **Observable/recoverable:** obligations/deadlines published via observation; rejections name enabling tools.
- **Settled/durable:** one-time settlement; invariants and snapshots survive the year boundary.
- **Repeatable/economical:** a second filing cycle works; FSA income is not assumed in the profit verdict.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
