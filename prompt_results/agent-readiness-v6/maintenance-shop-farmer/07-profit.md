# Stage 7 — Profit

Persona question: do parts, service, repair, fuel, labour, downtime, avoided breakdown loss, resale basis, cash and NAV reconcile across preventive / reactive / no-maintenance controls under `standard` and `realism_v1`?

## Gate result

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | All relevant reads are public: `get_machinery_status`, `manage_shop action=status|due`, `get_observation`, `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_finance`. [S] |
| Reachable | Pass | Shop/register tools available in M/A/E; `schedule_maintenance` in E; Night runs without agent rounds. [S] |
| Executed | Pass | Ledger postings for parts, shop jobs, scheduled service, direct repair, fuel (`postWorkOrderCosts`), payroll and Night obligations all run. [S] |
| Effective | Partial | State/cash/NAV variables do move, but direct repair can mint NAV (MSH-16) and pivot-fire structure damage understates loss (MSH-18), so the profit reconciliation is not trustworthy for those paths. [S] |
| Observable/recoverable | Pass | `get_nav_breakdown` reconciles parts to whole (`reconcileNavBreakdown`), statements derive from the same journal (`lat.md/finance.md#Lifecycles and reports`). [S] |
| Settled/durable | Pass | Double-entry ledger, once-keys, invariants after each tool, year-boundary settlement (`finance-night.md`). [S] |
| Repeatable/economical | **Not verifiable** | No fixed-seed 365-day public-dispatcher probe was run (operator forbade tests and no provider authorization). Source alone cannot prove a dispatcher path succeeds or that the persona is profitable. [S] + limitation |

## Cost and value ledger (source-derived, no runtime numbers)

| Item | Authority | Cash | NAV | Evidence |
| --- | --- | --- | --- | --- |
| Parts order | `orderParts` → `pay()` | debit `repairs`, credit `cash` (`costCents = catalog cost × floor(qty)`) | none (expensed at order) | [S] `shop.ts#orderParts:178-234`, `#pay:157-176` |
| Shop repair job (open) | `openRepairJob` | debit `repairs`, credit `cash` (`full*gain`) | unchanged until completion | [S] `shop.ts:344-389` |
| Shop job (complete) | `completeRepairJob` | none | + realistic resale delta from `repairMachine` → `withRecomputedResale` | [S] `shop.ts:425-466` |
| Scheduled Night service | `machineMaintenanceCostCents` | debit `repairs`, credit `cash`, floored at NAV gain | + service resale delta, no mint | [S] `machinery.ts:253-261`; `machinery-system.ts:2713-2780` |
| Direct dealer/yard repair | `machineRepairQuote` | `repairs` debit `parts+labour`, `cash` credit `labour`, `inventory` credit `parts` | + haircut resale delta; **can exceed cash charge** (MSH-16) | [S] `registry/machinery-repair.ts:415-495` |
| Fuel | `machineFuelBurnL`, `fuelDeliveryCostCents`, `postWorkOrderCosts` | debited at work-order settlement | no direct NAV bucket | [S] `machinery.ts:1552-1583`; `fuel-pricing.ts#fuelDeliveryCostCents`; `scheduler/index.ts#postWorkOrderCosts` |
| Labour (yard repair) | `updateWorkerDay` / owner hours | accrues `payAccruedCents` or `workedHoursToday` | wage payable via Night payroll | [S] `registry/machinery-repair.ts:352-414` |
| Downtime / avoided breakdown | `repairDowntimeDays`, `readyTickAfterDays`, `rollBreakdown` | none directly | condition preserved / restored; breakdown hazard reduced by maintenance | [S] `machinery.ts:1011-1039,1195-1203,446-463` |
| Resale / sale | `machineSaleQuoteCents`, `auctionSettlement` | cash from sale | NAV reads recorded resale once | [S] `machinery.ts:1905-1910`; `scoring.ts:781` |

## Control comparison status

- **Preventive vs reactive vs no-maintenance controls:** the engine supplies the mechanics (wear/hazard/uplifts, scheduled service, shop jobs, direct repair, once-keyed settlement) but **no persona-specific, fixed-seed paired counterfactual was executed or recomputed in this audit**. [S for mechanics; not verified for outcomes]
- **`standard` vs `realism_v1`:** source differences relevant to this persona are disclosed: `applyMachineOdometer` runs in every ruleset via `accumulateMachineOdometerKm` at 10 km/work-hour (`machinery-system.ts:2361-2386`, `machinery.ts:2177-2204`), while the realism-only odometer writer `recordMachineDistanceKm` is the additive observer seam; `get_upkeep` returns only the reserve proxy in `standard` so deferred-upkeep debt is cosmetic there; `disposalCompoundingNight` is a strict no-op when realism gating is off (`lat.md/finance-night.md:15`); `machineryNeglectUpliftWithLedger` is live in the breakdown pass for both rulesets (`machinery-system.ts:429-435`). No economic differential was measured. [S]
- **Committed-artifact caution:** `docs/reference/scripted-year-baseline.json` / `lat.md/scoring.md#NAV and counterfactual evidence` record reference attempts as `profitable:false` on seeds 1–3 with seed 3 the fallback for lens deltas; these are dated, generic persona-lane artifacts, **not** evidence of maintenance-shop persona profitability. [A]/[H]
- **Seed 1 caution:** `--seed 1` is the CLI default and only an example run context; neither it nor generic reference profitability establishes this persona's viability. [S]

## Verdict

**Technical support:** partially functional — the money/NAV machinery exists and posts once, but two source-verified defects (MSH-16 mint, MSH-18 stale structure write-down) break profit reconciliation on their paths.

**Economic viability:** **Not verifiable.** Runtime behavior was not re-probed (no fixed-seed public-dispatcher probe, no tests, no live model). A source-only audit may establish the MSH-16 impossibility/mint, but it cannot claim that a 365-day maintenance-shop season reaches terminal state profitably. Any profitability claim would require an authorized fixed-seed probe comparing preventive, reactive and no-maintenance controls on both rulesets.

## Evidence matrix

| Claim | Class | Source |
| --- | --- | --- |
| All money/NAV authorities and balanced postings exist | [S] | `lat.md/finance.md`, `finance-night.md`, `scoring.md`; `engine/ledger.ts`, `engine/scoring.ts` |
| Persona-relevant ruleset differences disclosed | [S] | `machinery-system.ts`, `machinery.ts#recordMachineDistanceKm`, `lat.md/machinery-labor.md#Acquisition and auctions`, `finance-night.md:15` |
| Direct-repair mint and structure mispricing break reconciliation | [S] | MSH-16, MSH-18 in [06-value-effects.md](06-value-effects.md) |
| Reference artifacts not persona-specific | [A]/[H] | `lat.md/scoring.md#NAV and counterfactual evidence`, `docs/reference/scripted-year-baseline.json` |
| Seed-1 365-day persona outcome | Not re-probed | Static evidence only |

## Stage verdict

**Not verifiable for economics; partially functional technically.**
