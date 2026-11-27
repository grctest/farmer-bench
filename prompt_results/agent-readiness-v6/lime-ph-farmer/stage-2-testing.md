# Stage 2: Testing

## Verdict

**Partially functional.** soil_test charges per composite, uses seeded turnaround of 1-3 business days and gates results until available; nitrate credit timing is through result availability.

## Public surface and trace

- **Public tool / action:** soil_test (*; mutation blocked during non-interactive Night) with field_id/fieldId, sampling_mode/standard|precision_grid, zone_id/zoneId
- **Exact schema / aliases:** samplingMode aliases; zone optional; composite count from zones.
- **Registration & availability predicate:** fieldWorkToolEntries (tools/registry/field-work.ts), field-work-advisory helpers.
- **Handler:** createSoilTestRecord (soil-test.ts:343) at field-work.ts:680; soilTestResultAvailable at :777.
- **Engine mutation:** Records test with costCents and availableAt.
- **Scheduler / Night caller:** Business-day turnaround advanced by clock; no separate Night helper needed.
- **Persisted state & invariants:** extendedSystems soil-test records; zones/prescriptions.
- **Observation / alert:** Result availability gating in reads (observe.ts:717, :888).
- **Ledger / NAV settlement:** postLedgerEntry for composite cost.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One soil_test entry (source-verified). |
| Reachable | Field/zones (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Results gated by availability (source-verified). |
| Observable | Availability in reads (source-verified). |
| Settled | Cost posted (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Composite cost 1,500 cents | source-verified | soil-test.ts:11 |
| Turnaround 1-3 business days via addSoilTestBusinessDays | source-verified | soil-test.ts:308, :316, :389 |
| Result available only when soilTestResultAvailable | source-verified | soil-test.ts:430 |
| Nitrate credit/IDW interpolation live | source-verified | soil-test.ts:512 |

## Notes

No additional stage-specific notes.
