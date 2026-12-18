# Stage 4 - Worst time to engage and window consequences

**Gate (Effective/Observable):** accepting too late (after bloom) or too early (before colonies are living/available) cannot quietly produce a paid contract with no pollination effect; the four settlement-risk strings distinguish a real bloom from a calendar guess; a late accept cannot be backdated; `endDay` closes the opportunity at a phase boundary.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Late accept is refused | Offers become `observationOnly` once the window has started and accept rejects them with `POLLINATION_WINDOW_ELAPSED` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:119`, `:399-413`) | source-verified |
| No backdating | `acceptedYearIndex`/`acceptedDay` are copied from the live clock (`registry-apiary-contracts.ts:488-490`); the invariant rejects a same-year contract with `acceptedDay >= startDay` (`src/farmbench/engine/state/invariants-livestock.ts:789-790`) | source-verified |
| Too-early colony death is reconciled | Winter loss cancels accepted contracts naming a removed colony, releases seams, refunds the once-keyed deposit and emits `APIARY_CONTRACT_CANCELLED` (`src/farmbench/engine/bees.ts:984-1049`, `:1890-1908`) | source-verified |
| Four risk strings exist | `'crop in bloom'`, `'projected window elapsed'`, `'projected bloom from <stage>'`, `'calendar bloom fallback'`, `'nectar season fallback'` (`registry-apiary-contracts.ts:124-130`, `:203-205`; factors at `src/farmbench/engine/bees.ts:457-474`) | source-verified |
| Risk factor prices the *offered label* | `settlementRiskFactor = pollinationSettlementRiskFactor(contract.settlementRisk)` (`src/farmbench/engine/bees.ts:1780-1782`), not the delivered basis | source-verified |
| `'crop in bloom'` is unreachable by accept | A flowering stand yields `startDay = today - 7`, hence `observationOnly`, hence rejection; the only accept with that label needs an inconsistent stand whose persisted stage is flowering below 50% GDD (`registry-apiary-contracts.ts:100-131`, `:399-413`) | source-verified |
| Every deliverable field offer is priced 0.85 | Accepted field offers always carry `projected bloom from <pre-flowering stage>`: `endDay` is never before today (it falls back to `today + 14`), and `stage !== 'flowering'`; the prefix maps to 0.85 (`src/farmbench/engine/bees.ts:472`) | source-verified |
| Missing risk is priced best | `pollinationSettlementRiskFactor(undefined)` returns `1`, better than any real accepted offer (`src/farmbench/engine/bees.ts:466-474`) | source-verified |
| Mismatch is admitted but not repriced | `riskMismatch` only adds a `settlementNote`; the factor stays the offered one (`src/farmbench/engine/bees.ts:1841-1875`) | source-verified |
| Calendar offers cannot deliver by acceptance alone | No `fieldId` -> no seam -> `deliveredColonyIds` is empty -> booking settlement, while honey is suppressed for the nectar season (`registry-apiary-contracts.ts:194-207`, `:508-509`; `src/farmbench/engine/bees.ts:1294-1304`, `:1712-1736`) | source-verified |
| `endDay` is a Night boundary | Settlement requires `completedClock.phase === 'night'` and `day >= endDay` (`src/farmbench/engine/bees.ts:1703-1711`); the day loop runs morning to night (`src/farmbench/engine/clock.ts`) | source-verified |
| Overlap accrues without a year check | `contractsWithOverlap` tests only `day >= startDay && day <= endDay`, so a next-year contract grows `bloomOverlapDays` during this year's bloom (`src/farmbench/engine/bees.ts:1559-1580`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `accept_contract` (`offerId`, `hiveCount`, `fieldId?`, `cropId?`) and `cancel_contract` (`contractId`).
- **Registration and availability predicate:** `manage_bees`, `M/A/E`, always advertised (`src/farmbench/tools/livestock/apiary.ts:40-52`).
- **Handler:** `manageApiaryContracts` (`registry-apiary-contracts.ts:212-581`).
- **Engine mutation:** contract + seams + deposit on success; original state on every rejection (`:346-578`).
- **Scheduler/Night caller:** apiary tick settles at `endDay` Night and reconciles winter loss (`src/farmbench/engine/bees.ts:1559-2048`).
- **Persisted state and invariants:** contract days/year/status, `bloomOverlapDays`, `settlementRisk`, settlement fields; `assertApiaryContracts` (`src/farmbench/engine/state/invariants-livestock.ts:763-868`).
- **Observation/alert:** `settlementRisk`, `bloomOverlapDays`, `deliveryBasis` per colony (`src/farmbench/engine/observe-views.ts:4472-4489`); cancellation notice; no settlement notice.
- **Ledger/NAV settlement:** deposit at accept, remainder at `endDay` Night (`registry-apiary-contracts.ts:520-540`; `src/farmbench/engine/bees.ts:1910-1951`).
- **Exact source symbols:** `pollinationSettlementRiskFactor`, `POLLINATION_SETTLEMENT_RISK_FACTORS`, `observationOnly`, `contractsWithOverlap`, `reconcileApiaryContractsAfterColonyLoss`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** Late acceptance is blocked and cannot be backdated, and colony loss unwinds an accepted contract. But the risk strings do not distinguish a real bloom from a guess in any priced sense: every acceptable field offer is a projection and always pays the same 0.85 factor, while an absent risk pays 1.0; the earned basis (overlap days) is recorded but never prices the fee. Calendar offers are the worst engagement: they suppress honey all season with no placement and settle booking-only. Overlap also accrues for next-year contracts in the wrong year. See BEE-H5, BEE-H4, BEE-M1 and BEE-H1.
