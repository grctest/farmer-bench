# Verification — flower cooler

**Method / labels.** Direct reads of current `src/farmbench/` and designated `lat.md/` on 2026-11-28. Prior packs are **historical/committed-artifact**. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All findings are **source-verified**. Direct `grep` for `flower_cooler` across `src/farmbench` returns no matches.

| Step | Current symbol | Evidence |
|---|---|---|
| Registry/tools | `TOOL_REGISTRY`, `infrastructureToolEntries`, `storageToolEntries` (`hold_flowers`) | source-verified |
| Schema/availability | fallback schemas; `availableToolsForState` (no cooler predicate) | source-verified |
| Handler | `holdFlowers` (storage.ts 1034-1131): lot metadata write, no capacity/ledger | source-verified |
| Engine | `advanceFlowerQuality` (flower-quality.ts 134-151) reads lot setpoints; no cooler asset | source-verified |
| Night | no nightly bunch-decay caller tied to a cooler asset | source-verified (absence) |
| Observation | `projectInfrastructureView` (no cooler view); sale tools via `settledLotPriceCents` | source-verified |
| Ledger/NAV | `postLedgerEntry`, `scoring.ts#collectRawSums`, `infrastructureAssetNavValueCents` (no cooler bucket) | source-verified |
| Invariants | `assertInfrastructureState` (no cooler kind), `assertStateInvariants` | source-verified |

| Stage | Verdict | Finding(s) |
|---|---|---|
| 01 Identity | Fail | F-C1 |
| 02 Construction | Fail | F-C4 |
| 03 Bunch capacity | Fail | F-C2 |
| 04 Holding setpoints | Partial (lot-level only) | F-C5 |
| 05 Nightly decay | Partial (lot-level only) | F-C5 |
| 06 Decay-to-price | Functional for lots, no cooler gate | F-C3 |
| 07 Inspection/failure/weather | Fail | F-C5, F-C1 |
| 08 Enabling tool | Fail | F-C3 |
| 09 Operating cost | Fail | F-C4 |
| 10 Observation/recovery | Fail | F-C2, F-C3 |
| 11 Resale/NAV | Fail | F-C4 |
| 12 Failure modes | Fail | F-C2, F-C5 |
| 13 Profit/invariants | Not verifiable | F-C4, F-C6 |

**Positive checks (source-verified):** caller `holdingTempC`/`holdingRhPct`/`grade`/`priceCents` are ignored by `holdFlowers` and echoed in `ignoredArgs`; `hold_flowers` rejects non-floral lots (`NON_ORNAMENTAL_LOT`) and non-positive quantities. **Limitation:** source proves absence of the asset; it cannot prove a dispatcher path or profitability. No runtime claim is made.
