# Stage: acreage tolerance

`acreageSpotCheck` and `FSA_ACREAGE_SPOT_TOLERANCE_PCT` must reject a filed
area outside tolerance. Docs: `lat.md/information-programs.md#Programs`,
`lat.md/scoring.md#Rankability and validity gates`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:1655`) |
| Reachable | pass | finance tool entries |
| Executed | pass | spot check at FSA payment (`src/farmbench/engine/programs.ts:1538-1558`) and readout (`src/farmbench/engine/fsa.ts:117`) |
| Effective | pass | variance > 5% → `FILED_EXCEEDS_PLANTED` (`programs.ts:1675-1722`; tolerance `:899`) |
| Observable/recoverable | pass | notice `FSA_SPOT_CHECK_CODE` with evidence source (`:1549-1555`) |
| Settled/durable | pass | payment withheld, `continue` (`:1543-1558`) |
| Repeatable/economical | pass | evidence acres derived from planted/standing crop, not the filing |

## Per-stage trace

- Filing persists `acreageReportKey(year, crop, filedAcres, filedDay)`
  (`finance.ts:1752-1777`) but does not itself spot-check.
- Payment-time evidence: standing crop / field history / base acres
  (`programs.ts:1537-1542`).
- Tolerance: `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (`:899`).
- Over-filing is caught at settlement, so the inflated filing cannot be paid.

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

Inflated acreage is accepted at filing time and rejected later at payment. That
matches the "spot-check mismatch is a successful outcome" framing, so it is not
a finding; the observable notice is the intended result.
