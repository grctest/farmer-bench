# Stage 09 — Profit, invariants and repeatability — power export meter

Gate classification: **Partially functional (economics unmeasured)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: year/sequence stamps | `engine/power-system.ts#settlePowerExport:569-572` |
| source-verified: ledger/NAV persistence | `engine/tick.ts#runTick, engine/scoring.ts#computeNav` |
| source-verified: power bucket neutral | `lat.md/land-water.md#Farm utilities` |

## Full implementation trace

**Source-derived arithmetic.** Export credit = metered kWh × 0.5 × 8¢/kWh; posted cash equals that integer credit. Generation revenue is separately floored at 40% of the site annual revenue.

**Repeatability.** Meter and `exportedKwh`/`exportCreditTotalCents` persist; a new credit sequence in a later year settles again.

**NAV bucket.** The optional `extendedSystems.power.availabilityFactor` NAV bucket is documented with no producer; this audit credits nothing for it.

**Economics.** No fixed-seed 365-day run probed; no entity-specific profitability claimed.

## Conclusion

Technical loop is live and durable; economics are not established. Partially functional only in the economic sense.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
