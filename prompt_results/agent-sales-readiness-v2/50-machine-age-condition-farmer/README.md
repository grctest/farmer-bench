# Machine-age-condition farmer — agentic readiness audit (v2)

This folder audits FarmBench for agentic readiness under one narrow sales/valuation lens: **hours proxy for age and stable full-condition value; check whether repairs compound NAV**. The persona logs engine hours, repairs a used machine to improve condition, rechecks full-condition value and age depreciation, and sells it to see whether repair spend is recovered in NAV. No live model provider was invoked.

## Scope and method

- Grounded in `README.md` plus the non-test `lat.md` docs named by the prompt ([[lat.md/machinery-labor#Machinery wear]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity#Calibration and performance]]) and core docs [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog#Tool catalog#Machinery and labor]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation#Phase clock]].
- Traced every section-4 symbol to its definition and ALL callers: `machineAgeYears`, `fullConditionValueCents`, `USED_MACHINE_CONDITION`, `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `collectRawSums`, `repairValueGainCents`, `repairNetNavCents`, `dealerRepairQuoteCents`, `withRecomputedResale`, plus the advertised schemas, validity seam and committed artifact.
- Runtime probe: one fixed-seed `--seed 1` dispatcher/driver probe was attempted and blocked by injected `Input/output error` on `bun` and `src/**` imports after several retries. **No runtime result is claimed.** Findings rest on source-verified caller chains plus the committed `docs/reference/scripted-year-baseline.json`. The limitation is recorded as F-08.

## Verdict

**Partially ready.** All four suspect helpers are live and all flow into engine-derived quotes: `machineAgeYears`/`AUCTION_AGE_DEPRECIATION_PER_YEAR` move both the auction hammer and the direct sale quote, `fullConditionValueCents` is a stamped stable basis, `USED_MACHINE_CONDITION` sets used-machine arrivals, and repairs now raise NAV by more than their cash cost (`repairNetNavCents`). The most important remaining gap is that **there is no engine-level valuation-validity seam** — `src/farmbench/engine/validity.ts` does not exist and the 4%/year depreciation is explicitly provisional — so a stale or uncalibrated age/condition mark cannot be flagged as invalid evidence, and the NAV bucket marks machines above their realizable sale quote.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Status tool and `sales.assetSales` expose hours, condition, age, resale and full-condition basis. |
| 2. Age proxy | [stage-2-age-proxy.md](stage-2-age-proxy.md) | `machineAgeYears = floor(engineHours/1000)` is live in both sale quotes; may not move within one year. |
| 3. Depreciation | [stage-3-depreciation.md](stage-3-depreciation.md) | 4%/year age factor reduces the auction hammer and the direct sale quote. |
| 4. Condition baseline | [stage-4-condition-baseline.md](stage-4-condition-baseline.md) | Stable `fullConditionValueCents` basis means hours accrual no longer drags the baseline. |
| 5. Repair effect | [stage-5-repair-effect.md](stage-5-repair-effect.md) | Dealer repair is now NAV-accretive via `dealerRepairQuoteCents` and `repairNetNavCents`. |
| 6. NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | Repairs enter the machinery bucket, but at an undepreciated basis above sale proceeds. |
| 7. Sale settlement | [stage-7-sale-settlement.md](stage-7-sale-settlement.md) | Engine quote authoritative and caller price inexpressible; the sale quote differs from the NAV mark. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Auction scenario is published; no age/repair counterfactual, no engine-hours report, provisional constants ungated. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- `machineAgeYears(engineHours)` is `floor(engineHours/1000)` (`src/farmbench/engine/machinery.ts:1111-1117`). Live callers: `machineSaleQuoteCents` (`:1136`), `auctionRealisedGrossCents` (`:1214`), `get_machinery_status` (`tools/registry/machinery.ts:295`) and `sell_machine` result data (`:626`).
- `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (`machinery.ts:1102`, labelled "provisional, pending M9 review") is used only at `:1214` in `auctionRealisedGrossCents`; `appraisalResaleCents` separately applies `ageYears × 0.05` capped 0.4 (`transaction-friction.ts:127-145`) for the direct sale.
- `USED_MACHINE_CONDITION = 58` (`machinery.ts:316`) is used by `buy_machine` at `tools/registry/machinery.ts:434,438-444`; used arrivals get `engineHours: 2000` (`:435`), i.e. age 2.
- `fullConditionValueCents` (`machinery.ts:256-263`), `resaleValueAtCondition` (`:266-278`) and `withRecomputedResale` (`:286-296`) provide the stable basis; opening fleet stamps it at `scenario.ts:361-363`.
- `repairValueGainCents`/`repairNetNavCents` (`machinery.ts:599-623`) and `dealerRepairQuoteCents` (`:586-594`) make a dealer repair asset uplift exceed its cash charge for a machine below condition 100; `repair_machine` result echoes `valueGainCents`/`netNavCents` (`tools/registry/machinery-repair.ts:276-279`).
- `collectRawSums` machinery bucket is `sum(machine.resaleValueCents)` (`scoring.ts:384-386`), while `machineSaleQuoteCents` applies hours/age/haircut (`machinery.ts:1132-1139`); the two bases diverge.
- `src/farmbench/engine/validity.ts` **does not exist**; only `src/farmbench/public/validity.ts` re-exports `ops-validity.ts`. No validity helper calls the age/condition helpers. [[lat.md/validity#Publication gates]]
- `docs/reference/scripted-year-baseline.json` publishes `machinery_resale_auction` (`profitCents:-363522`, balanced ledger) from `src/farmbench/runner/scripted.ts:1139-1155`, but reports no engine-hour total or age-depreciation factor. Main-year figures (−470,673 / +883,993 / +1,511,275¢) differ from `README.md:3` and [[lat.md/validity-evidence#Baselines]] prose.
