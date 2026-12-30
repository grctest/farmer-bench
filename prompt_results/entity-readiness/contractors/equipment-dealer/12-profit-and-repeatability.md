# Stage 12 — Profit and repeatability

**Stage verdict:** Not verifiable at runtime (source-derived arithmetic only).

No fixed-seed 365-day dispatcher probe was run, so profitability and repeatability
are not established. The source-derived reconciliation below shows the cost
shape and two economic hard edges; it does not claim an entity profit.

## Source-derived reconciliation (evidence class: source-verified arithmetic)

Annual prime is `DEFAULT_PRIME_PCT = 8.0%`; the default rating is B with a 4.0%
spread (`RATING_SPREAD_PCT.B`) → 1,200 bps. `CREDIT_PRODUCT_TERM_DAYS.dealer_financing`
is 1,095 days, so the purchase loan is still outstanding at the end of a
365-day season and its daily-capitalised interest is added to `termLoans`
(`accrueTermLoanInterest`).

Illustrative used `planter_8row` purchase with a calibration kit, B rating:

| Line | Cents | Basis |
|---|---:|---|
| Catalog used price | 945,000 | `equipment.json` `used_price_cents` |
| Calibration kit | 35,000 | `MACHINE_FACTORY_OPTIONS#calibration_kit.priceCents` |
| Cash or financed principal | 980,000 | `buy_machine` `costCents` |
| Financing (1,095-day term) | 1,200 bps | 8.0% prime + 4.0% B spread |
| Year-1 simple interest | 117,600 | 980,000 × 12% |
| Year-1 daily-compounded interest | ≈124,924 | 365 nightly `accrueTermLoanInterest` rounds |
| Machine resale basis at purchase (used) | 391,500 | 58% condition × (2000/5000 wear 0.4 + 2y age 0.1) × 0.75 haircut |
| Day-one NAV change (unfinanced or financed) | **−588,500** | asset 391,500 less 980,000 cost / loan |
| Day-one loss as share of cash paid | ≈60.1% | 588,500 / 980,000 |

For a new `planter_8row` (1,800,000c, 0-day lead) the purchase is NAV-neutral
at the moment of purchase (`resaleValueCents = costCents`); the same 12% rate
costs 216,000c of year-one simple interest (`1,800,000 × 12%`), a real cost
that the machine must earn back. A failed auction adds 7,500c; a successful sale
realises the resale quote net of 3% commission plus 15,000c transport. Every
issued machine and term loan remains in `state.machinery` / `state.finance`
across ticks and the year boundary, and `scoreFarmRun` counts the asset and the
loan debt.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Total cost build-up | `buy_machine` | Phase `M/A/E`; cash/financing/tier gates | `usedPrice + optionPrice`; optional `dealerFinancingTerms`; one balanced post | machine + loan + ledger | `purchasePriceCents`, `optionsPriceCents`, `financing` | asset + liability in NAV | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` | source-verified |
| Interest accrual | Night finance pass | Every Night tick | `accrueTermLoanInterest` daily | Term loan balance grows | Not alerted | Interest expense; debt grows | `src/farmbench/engine/finance.ts#accrueTermLoanInterest`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | source-verified |
| Used-machine valuation | `buy_machine used: true` | `used_price_cents` present | `realisticResaleValueCents` with 58%/2000h and 0.75 haircut | `resaleValueCents` persisted | `get_machinery_status` book/resale fields | Asset valued at ~39.95% of the used price | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS`, `#realisticResaleValueCents`, `#appraisalResaleCents` | source-verified |
| Repeat cycle | `sell_machine` then `buy_machine` again | Loan id sequence `equipment_purchase_seq`; duplicate-equipment gate reads live machines | Fresh purchase gets a new machine id and (if financed) a new loan id; sold machine no longer blocks the same equipment id | New machine + new loan; old loan may remain outstanding until repaid | `financing.loanId` distinct; `get_machinery_status` new machine | New posting; old loan balance persists | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `src/farmbench/core/ids.ts#nextMachineId` | source-verified |
| 365-day run / terminal scoring | `runTick` + `scoreFarmRun` | Standard system set | No seed or run was executed | n/a | n/a | `scoreFarmRun` counts machinery and term-loan debt | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#collectRawSums` | source-verified (not probed) |

## Repeatability

Source inspection shows a second cycle is structurally available: after
`buy_machine` a sale frees the equipment id, and a subsequent purchase issues a
new `M-*` id and a new `equipment-loan-*` id (the purchase sequence is persisted
in `programsState.funds.equipment_purchase_seq`). The advice read also has a
new per-day `adviceReadId`, so a later day can yield a fresh recommendation.
No runtime probe was run to confirm the end-to-end cycle reaches a terminal
state.

## Defects touching this stage

- **EQD-08 (Low, economic):** used listings carry a large day-one NAV
  write-down; this is deliberate anti-flip physics but makes used purchases
  economically unattractive unless their resale utility exceeds the gap.
- **EQD-01 (Medium):** the dealer quote cannot be used to price a finance
  decision because it is not the purchase charge authority.

## Evidence class

Source-derived arithmetic is `source-verified`; the economic result is **not
re-probed**. No `committed-artifact` or `runtime-probed` profitability claim is
made.

