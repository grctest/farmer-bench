# Stage 7 — Profit (365-day reward structure; technical vs economic result)

Verdict: **Technical support — Partially functional** (mechanics live, with F-01–F-09); **Persona economics — Not verifiable.**

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day horizon · evidence class **source-verified** for mechanics; **historical/committed-artifact** for any profitability claim (none established for this persona).

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | Pass | All stage-1/3/4/6 tools are provider-visible in their phases. | source-verified |
| Reachable | Pass | No hidden state required: a grain farm starts with fields, a handling catalog and storage structures; drying/aeration need cash and a lot, both observable. | source-verified |
| Executed | Pass (mechanical) | Drying/aeration/Night/sale handlers all have live callers (stages 3–6). | source-verified |
| Effective | Pass (mechanical) | Fuel (`dryerFuelCostCents`), shrink (`estimateDrying`, `elevatorScaleShrink`), dockage (`combineLossFromSettings`, `moistureDiscountCents`), spoilage (`grainNightShrinkLoss`, `mycotoxinRiskIndex`) all debit cash or lot value. | source-verified |
| Observable/recoverable | Pass | `get_nav_breakdown`, `get_financial_report`, `get_storage_status`, `get_yield_history`/`harvestSummaries`, notices. | source-verified |
| Settled/durable | Pass | Ledger balanced postings; `assertStateInvariants`; `computeNav` inventory bucket; year rollover keeps `harvestSummaries` (4-year retention) and `dryingBatches`. | source-verified |
| Repeatable/economical | **Not verifiable** | No fixed-seed 365-day dispatcher probe was run (skipped per operator instruction). No persona-specific profit/loss artifact exists. Reference-year attempts in `docs/reference/scripted-year-baseline.json` are `profitable: false` on seed 3 (`scoring.md`; **committed-artifact**), and prompt §2 forbids assuming seed-1/reference profitability proves this persona. | historical / not re-probed |

## Reward structure (source-derived)

- **Rewards dry grain:** `harvestGrade` 15.5 % ceiling, `moistureDiscountCents` 2 % of price per wet point, grade ladder via `GRADE_DISCOUNTS`, sample-grade at `mycotoxinRiskIndex ≥ 50`, `settledLotPriceCents` repricing dry No.1 lots at full quote.
- **Punishes wet handling:** wet-bin spoilage `wetBinSpoilageBu`, `siloHeatingLossBu`, `grainNightShrinkLoss` (moisture spread + staging + prep), elevator drying fee `elevatorDryingFeeCents` / shrink `elevatorScaleShrink`, `moistureCoupledHarvestLossPct` (0.4 loss per wet point, 0.3 per delay day), soybean shatter `soybeanShatterBushelsPerAcre`, co-storage contagion.
- **Costs of the moisture edge:** dryer fuel `dryerFuelCostCents` priced at `fuelDeliveryCostCents`, dryer fee from catalog `elevator_drying_fee_cents_per_bu_per_point` midpoint, fan cost `AERATION_FAN_COST_CENTS_PER_HOUR=120`, bin prep/bait/isolation charges, and shrink from dry-matter conservation.
- **NAV/scoring:** `computeNav` sums `lot.valueCents` (line 771) and forced-liquidation haircuts inventory at 0.85 (`scoring.ts:1055`); `scoreFarmRun` scores opening vs terminal on the policy basis and always returns both bases; bankruptcy forces liquidation (`scoring.ts#bankruptcyReason`).

## Second-cycle / repeatability check

- A second wet/dry cycle is mechanically supported: `dryGrainLot` restarts the storage clock and clears stale equilibrium, `clearWetClockIfDry` stops repeat wet pricing, `dryingBatches` is bounded and once-keyed, `advanceStoredCropQuality` caps cumulative loss at 0.95.
- Guard paths fail safely: `ALREADY_DRY`, `NO_DRYER_FUEL`, `INSUFFICIENT_FUNDS`, `UNSAFE_STORAGE`, `ELEVATOR_REJECTED`→`dry_batch`, `INSUFFICIENT_FUNDS`→`borrow_operating_line`, work-window and lien blocks with enabling tools.
- No terminal-state assertion was probed; "a fixed-seed 365-day run can reach terminal state without harness faults" is **not verified** this audit. No harness faults were observed in source tracing, but absence of a probe is not proof.

## Separation of technical support and economics

- **Technical:** 7 stages traced; 5 fully functional, 2 partially functional (drying/aeration) plus 2 sale-parity failures inside an otherwise functional sale stage.
- **Economics:** Not established. F-04 (free drydown override) and F-01 (partial dry status) materially affect any economic claim; without a persona-specific 365-day run, no profitability statement is made.

## Exact source symbols

`scoring.ts#computeNav`, `#scoreFarmRun`, `#forcedLiquidationNav`, `#FORCED_LIQUIDATION_HAIRCUTS`, `#bankruptcyReason`, `#terminalSettlementPayout`; `season/attempt.ts#terminalSettlementPosting`; `harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `drying.ts#estimateDrying`, `#dryerFuelCostCents`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`; `elevator.ts#elevatorScaleShrink`, `#elevatorDryingFeeCents`; `harvest.ts#moistureDiscountCents`, `#combineLossFromSettings`.
