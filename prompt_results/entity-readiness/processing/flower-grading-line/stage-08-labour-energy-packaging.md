# Stage 8 - Labour, energy and packaging costs

Postharvest grading posts labour and energy from persisted batch size and published rates. Packaging is only posted on value-added batches.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Labour | `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` | `src/farmbench/engine/postharvest.ts:193,527-532` | Pass |
| Energy | `energyCentsPerKg` | `postharvest.ts:533` | Pass |
| Ledger | `postLedgerEntry` | `postharvest.ts:610-633` | Pass |
| Packaging | `PACKAGING_COST_CENTS_PER_KG` | `src/farmbench/engine/value-added-processing.ts:295,750-752` | Not on grading |

## Trace

- Labour = `labourMinutesPerKg * consumedKg * 30 / 60`; energy = `energyCentsPerKg * consumedKg` (`postharvest.ts:527-534`).
- Costs debit `labor`/`utilities` and credit `cash` (`postharvest.ts:610-633`).
- A caller cannot supply a zero-cost label: costs are computed from the profile and consumed kg.

## Verdict

Fully functional for labour and energy; packaging is out of scope for the grading line.
