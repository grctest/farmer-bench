# Gate 3 — Progressive and bounded (cover mix)

Biomass, seedbank and service-credit effects grow and decay under explicit clamps and integer quantities.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late seeding and post-seed-set termination holds are reachable through public orders. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate interrupts the biomass/seedbank path once the stand exists. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Termination completion stamps the kill timing that decides seed-set escape. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Engine mutation | Late seeding misses the 750 GDD target at 0/25 °C; late termination escapes rye seed via `advanceWeedSeedbank`; service credit is a fixed 5,000¢/ac per field-year, never scaled by caller input. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Scheduler/Night caller | Nightly and seasonal passes compound biomass shortfall and seedbank growth with bounded integer quantities. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Biomass/GDD, seedbank counts and the service-credit watermark persist as integers. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | Seed-set-risk alerts disclose the deadline before escape becomes irreversible. | `src/farmbench/engine/intercropping.ts#intercropAlerts` |
| Recovery action | Late termination and re-seed act once with residual loss (reduced N/quality/weed benefit). | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | No sale path exists to absorb the decay; the credit is the only settlement. | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Ledger/NAV settlement | Seed, labour and the single service credit post once; no scaling mint. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified
