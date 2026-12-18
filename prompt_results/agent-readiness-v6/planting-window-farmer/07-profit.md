# Stage 7 — Profit

**Stage verdict: Not verifiable (economics); Partially functional (technical support).**
The source settles on-time vs late planting through physical yield, replant cost
and coverage — not caller labels — but no planting-window persona profit path was
run or committed, and the committed generic reference year loses money on every
committed seed. **Evidence class: source-verified for the settlement chain;
committed-artifact for reference profit figures; runtime not re-probed.**

## Settlement chain: planting date → cash → NAV (source-verified)

| Link | Symbol | Effect of on-time vs late |
|---|---|---|
| Booking | `registry-work-order-planting.ts#createPlantingWorkOrder`, `field-work.ts#plant_field` | Seed consumed only when bound; no charged proposal |
| Completion day | `crop-completion.ts:840,862-868` (`janDayOfYearFromRunDay`) | `calibratedPlantingYieldFactor` / `plantingDateYieldFactor` set `plantingFitness`; `finalPlantingCoverage` + `FINAL_PLANTING_VOID_FACTOR` 0.7 apply coverage void |
| Biological yield | `yield.ts#yieldPotential`, `#biologicalYield` | Fitness multiplies catalog ceiling; `cumulativeQuality` (including flowering heat) compounds |
| Harvest | `crop-completion-harvest.ts#applyHarvestCompletion`, `harvest.ts#harvestToInventory` | Matured stand → graded lot with engine-derived quality |
| Sale | `markets.ts#spotQuoteForLot`, `#sellSpotLot`, `market-sale-paths.ts#settledLotPriceCents` | Grade-adjusted state-derived quote; caller prices filtered/refused |
| Ledger / NAV | `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `scoring.ts#computeNav`, `#scoreFarmRun`, `#FORCED_LIQUIDATION_HAIRCUTS` | Cash/inventory/receivables post once; growing crop valued once via `crop-valuation.ts#growingCropValueCents` with the 0.85 haircut owned by `FORCED_LIQUIDATION_HAIRCUTS` |
| Replant cost | `registry-work-order-planting.ts#replantEconomics`, `#replantAssumptionsFor`, `input-market.ts#consumeSeedInventoryForPlantOrder` | A second seed charge is real and one-shot per work order |
| Coverage | `insurance-engine.ts#settleDuePreventedPlanting`, `finance/insurance-night.ts#insuranceSettlementNight` | Indemnity only with real policy/event/filing and no planted acres; late planting voids coverage |

No link in this chain reads an agent-supplied yield factor, grade, price or
indemnity label as authority (source-verified). `finalPlantingOverride` is
rejected at the public boundary (F28-05 residual only).

## Technical support vs persona economics

| Dimension | Result | Basis |
|---|---|---|
| Technical support | **Partially functional** — the physical/ledger chain is wired; F28-01/02/03/04/05 remain | Source-verified |
| Persona economics | **Not verifiable** — no fixed-seed planting-window persona run was authorized or executed | Operator forbade tests/live provider |
| Generic reference profitability | Does **not** establish persona profitability | `docs/reference/scripted-year-baseline.json` committed artifact |

Committed reference-year figures (committed-artifact, dated evidence only):

| Seed | `profitCents` | `profitable` |
|---|---|---|
| 1 | −23,045,970 | false |
| 2 | −27,508,202 | false |
| 3 | −16,597,981 | false |

These are the generic scripted driver, not the timing specialist, and all three
are losses. The changelog also records that only seed 3 was previously reported
as modestly profitable before later remediation; current committed data marks all
three unprofitable (`scoring.md#NAV and counterfactual evidence` notes committed
lenses on seed 3). **No persona-specific lens exists** in the committed
counterfactual registry (search of `V6_PERSONA_LENSES` and the baseline file found
no planting-window entry).

## Repeatability and guard paths

- Second cycle: seed consumption is keyed by `workOrderIds` and `seedSettled`
  markers; insurance claims are keyed by policy/event/year; prevented-planting
  paid keys block a second indemnity (source-verified).
- Guard paths fail safely: occupied perennial block, carryover, frost, seed
  shortage, capacity, capability and acreage fraud all reject or queue with
  actionable enabling tools (Stages 3–5).
- Terminal invariants: `state/invariants.ts#assertStateInvariants` runs at night
  close and snapshot reads; insurance-aware `assertInsuranceState` rejects a
  paid claim without a noticed/documented covered claim; `parsePersistedScore`
  reconciles profit against terminal − opening NAV (source-verified).
- 365-day horizon: `core/calendar.ts` fixes 365 days / 1,460 ticks and
  `season/manager.ts#SEASON_HORIZON_DAYS` is 365; a fixed-seed 365-day run can reach
  terminal state **by construction**, but no such run was re-probed.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed / Reachable / Executed | Pass for the production settlement chain | Stages 3–6 symbols |
| Effective | Pass — date/quality/coverage variables are engine-derived | `crop-completion.ts`, `yield.ts`, `insurance-engine.ts` |
| Observable/recoverable | Pass — deadlines, replant advice, insurance status, alerts with enabling tools | Stages 1,4,5 |
| Settled/durable | Pass — balanced ledgers, one-shot markers, invariant hub, scoring reconciliation | `ledger.ts`, `invariants.ts`, `scoring.ts` |
| Repeatable | **Pass by source**; not runtime-probed | Markers above |
| Economical | **Not verifiable** — no persona artifact; generic reference unprofitable on seeds 1–3 | committed-artifact |

## Material claims

- **source-verified**: full settlement chain, guard paths, invariants, horizon.
- **committed-artifact**: the three seed profit figures above; dated evidence, not proof of current source behavior or persona profitability.
- **historical**: changelog's older "seed 3 profitable" statement is superseded by the committed artifact's `profitable: false` flags.
- **not re-probed**: no 365-day dispatcher run, no persona profit measurement.
