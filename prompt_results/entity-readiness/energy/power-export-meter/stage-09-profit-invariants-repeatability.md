# Stage 9 — Profit, invariants and repeatability

## Stage question

Does a fixed-seed 365-day export season reconcile `metered kWh × 0.5 × 8¢` against posted cash, does a second year persist meter and settlement history, and is the optional `extendedSystems.power.availabilityFactor` NAV bucket neutral or produced?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All meter tools registered. |
| Reachable | Pass | source-verified | An upstream site settlement can fund the meter. |
| Executed | Pass | source-verified | Synchronous mutation. |
| Effective | Partial | source-verified | Outage gate defect (PE-01). |
| Observable | Pass | source-verified | Status reports meter, quote and stamps. |
| Settled & durable | Partial | source-verified | Fields persist but are not invariant-bounded (PE-03). |
| Repeatable | Pass | source-verified | Sequence/year stamps re-open settlement correctly. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Credit = metered × 0.5 × 8¢ | `settleEnergyContracts` 820; `powerExportQuoteCents` 593 | source-verified | For 1,000 kWh generated: 500 kWh credited to the meter, 500 kWh contracted paid 4,000¢ at site settlement; export settlement then pays the meter 500 × 8 = 4,000¢. Total 8,000¢ = 1,000 × 8¢. No double count because contracted kWh excludes the export share. |
| Cash equals quote | `settlePowerExport` 666-678 | source-verified | Cash debit = `quote.creditCents`. |
| Second year persists | `exportedKwh` accumulates (679); `lastExportYearIndex` guards per year | source-verified | Confirmed. |
| Power NAV bucket | `scoring.ts` 474-479 reads `availabilityFactor`; `power-system.ts#derivePowerAvailabilityFactor` 175-195 produces it when `runConfig.enablePowerAvailabilityBucket` is true (`run-config.ts` 312-316) | source-verified | **Prompt drift:** it has an opt-in producer, not "no producer". With the flag off it is absent and neutral (default 1). |
| Invariants | `invariants-extra.ts#assertLeverageState` 350-363 | source-verified | Meter fields not covered (PE-03). |

## Source-verified arithmetic

- Upstream solar settlement: 1,000 kWh generated → 500 kWh export share credited to the meter → 500 kWh contracted paid to cash.
- Export settlement: 500 kWh × 8¢ = 4,000¢ cash; meter reset to 0; `exportedKwh` +500.
- Repeat: without a new credit nothing pays; with a new credit the sequence guard allows one more settlement.

Arithmetic only; not a run.

## Source-verified specifics and gaps

- No double payment of the same kWh: contracted kWh excludes the export share and the export meter is credited once per settlement.
- Second-year history persists in `PowerState`.
- The power-continuity NAV bucket is opt-in and has a producer in current source; it is neutral only when the flag is off. It was not credited in any figure here.
- PE-01 and PE-03 remain.
- Runtime not re-probed; no runtime success claimed.
