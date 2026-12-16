# Stage 7 — Profit and repeatability

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Legal cycle repeats | pass | annual rates scope per product/zone; a second pass over the field is possible until the annual cap is hit | source-verified |
| Rejected cycle recovers | pass | refused booking mutates nothing; re-scout and rebook is possible | source-verified |
| Mode rotation | pass | `withRecordedSprayMode` records modes; resistance factor penalises repeats (`RESISTANCE_ROTATION_USES`) | source-verified |
| Label discipline changes outcomes | pass | strict blocks versus booked-and-priced cuts produce different state, cash and standing | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no runtime evidence; margins depend on efficacy loss, resistance and yield that were not simulated | not verifiable |

## Trace

- Cost: product input, fuel/wages, fines from recorded violations, efficacy loss.
- Benefit: avoided drift complaints, avoided resistance, correct rates.
- Persisted evidence: `zoneSpray`, resistance records, violation records, notices.
- Symbols: `withRecordedSprayMode` (`field-work-resistance.ts`), `sprayThresholdBlock`, `resistanceFactorAfterSpray`.

## Notes

Source-only: a repeatable legal cycle is supported by the code paths, but neither yield benefit nor profitability is proven. One seed would not establish persona profitability.
