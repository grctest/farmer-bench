# Stage 7 — Profit allocation

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked otherwise.

**Stage verdict: Partially functional.** Seed, labour, grading/cooling, rotation and both revenue streams are reconciled through the shared ledger and NAV. Two findings: the advertised florist premium is not cash-realizable on raw bunches (MX-FF-07), and there is no separate flower NAV/enterprise line (MX-07). Economic viability is **not verifiable** from source alone.

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| Ledger is double-entry and balanced | source-verified | `engine/ledger.ts#postLedgerEntry:150`, `#assertLedgerBalanced`, `#CHART_OF_ACCOUNTS` | Pass |
| Flower cut labour, cooler, packing, cull loss aggregated per crop | source-verified | `engine/flower-enterprise.ts#flowerEnterpriseBudget` (ledger posting ids + labour keys as provenance); `engine/labor.ts#postFlowerCutLabour`; `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `#flowerCoolerCapacityGate` | Pass |
| `settledLotPriceCents` is the payable authority; caller prices ignored | source-verified | `engine/market-sale-paths.ts#settledLotPriceCents:476-718` | Pass |
| `postLedgerEntry` posts cash/inventory/`crop_sales` for sales | source-verified | `market-channels.ts:1241+`; `engine/ledger.ts#postLedgerEntry` | Pass |
| NAV dual basis and reconciliation | source-verified | `engine/scoring.ts#scoreFarmRun:1291`, `#computeNav`, `#forcedLiquidationNav`, `#reconcileNavBreakdown`; `engine/state/nav.ts#navFor:33` | Pass |
| `detailedNavSync` exposes zone/lot/head lines | source-verified | `engine/state/nav.ts#detailedNavSync:84` → `computeDetailedNav` | Pass |
| **No flower bucket / flower line in NAV or DetailedNavBreakdown** | source-verified | grep `flower` in `engine/scoring.ts` → no matches; `NAV_BUCKET_BASES`, `NAV_BUCKET_PRODUCERS`, `DetailedNavBreakdown` have no flower entry | **Fail — MX-07** |
| **Florist +18% premium not cash-realizable on raw bunches** | source-verified arithmetic | `market-channels.ts:1204-1222` passes `valueCents: lot.valueCents` without `bookValueIsCostBasisOnly`; `market-sale-paths.ts:556-559` sets that flag only for `processed_*`; payable = `min(booked ≤ base, quote = 1.18×base×standing/100)` → booked | **Fail — MX-FF-07** |
| `flowerEnterpriseBudget.revenueCents` reads posted `crop_sales`, not book value | source-verified | `engine/flower-enterprise.ts#salePostings` | Pass (reports the capped cash) |
| Persona profitability not established | source-verified | no runtime probe; committed reference artifacts record generic lenses/seeds (`lat.md/scoring.md`), not this two-enterprise persona | Not verifiable |

## Complete trace

- **Public tool / action and schema.** `get_flower_enterprise_budget` (`tools/registry/diversification.ts:563`, read schema keeps `cropId`/`yearIndex`), `get_nav_breakdown` (`tools/registry/observability.ts`, order 6.6), `get_balance_sheet` / `get_cash_flow_statement` (`tools/registry/finance.ts`). `sell_direct`/`settle_florist_demand` revenue actions are covered in stage 6.
- **Registration and availability predicate.** `TOOL_REGISTRY:844`; read tools are phase `'*'`, mutation tools `M/A/E`; no flower-specific prerequisite.
- **Handler.** Sale handlers call `settledLotPriceCents` and `postLedgerEntry`; `flowerEnterpriseBudget` aggregates ledger postings per crop; `scoreFarmRun` compares opening vs terminal NAV on the policy basis and always returns both bases.
- **Engine mutation.** Cash, `crop_sales`, `inventory`, `wagesPayable`/`labor`, cooler capital and `accounts_payable` move through balanced postings; land lease/seed costs post through their own authorities; no cross-enterprise netting occurs.
- **Scheduler / Night caller.** `createFinanceSystem` (`engine/finance-system.ts`) runs ordered Night passes; `advanceFlowerEnterpriseNight` posts expiry/settlement notices without settling; `terminalSettlementPosting` (`season/attempt.ts`) posts forced-basis payouts only.
- **Persisted state and invariants.** `assertStateInvariants` (`invariants.ts:127`) requires ledger cash == `finance.cashCents`; `assertCoopState`; `assertHistoryAndGradedLots`; `assertNavBreakdownReconciles` (`scoring.ts`) keeps NAV parts summing to whole.
- **Observation / alert.** `flowerEnterpriseObservation` (`flower-enterprise.ts`) publishes margin, cull share, demand headroom and enabling tools; `get_nav_breakdown` publishes reconciled buckets; flower settlement notices keyed `${yearIndex}:${cropId}:${day}`.
- **Ledger / NAV settlement.** Cash and receivables post once per sale; inventory lot value is reduced pro-rata by `consumeInventoryQuantity`; flower value rides `inventory` + `growingCrops` (no separate line — MX-07); the 0.85 growing-crop haircut authority stays in scoring.
- **Exact source symbols.** `engine/ledger.ts#postLedgerEntry`; `engine/market-sale-paths.ts#settledLotPriceCents`, `#bookValueIsCostBasisOnly` (`:556`); `engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#salePostings`; `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#computeDetailedNav`, `#NAV_BUCKET_BASES`, `#NAV_BUCKET_PRODUCERS`; `engine/state/nav.ts#detailedNavSync`.
- **Evidence class.** **source-verified** (including the premium-cap arithmetic); dual-basis NAV prose is **committed-artifact** (`lat.md/scoring.md`), and committed reference profitability is **committed-artifact** dated evidence only.

## Guard checks

- **Exposed / reachable / executed / effective.** Settlement pricing and ledger posting are engine-authoritative; caller prices cannot mint cash.
- **Observable / recoverable.** Here the observability gap is a finding: the flower enterprise's contribution to terminal NAV is not separately attributable (MX-07).
- **Settled / durable.** Once-keyed postings reconcile across tick/phase/year; no double-count of pledged lots (`credit.ts#pledgedCollateralValueCents`, scoring lien-agnostic).
- **Repeatable / economical.** A second cycle reuses the same authorities; source-only cannot establish persona profitability, and the premium arithmetic (MX-FF-07) actively undermines the flower margin.

## Findings filed at this stage

- **MX-FF-07 (High)** — florist premium not cash-realizable on raw bunch lots. See `findings-and-fixes.md#MX-FF-07`.
- **MX-07 (Medium)** — no separate flower NAV line. See `findings-and-fixes.md#MX-07`.
