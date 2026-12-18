# Stage 7 — Profit (session, drench, treatment, power, follow-up costs vs weight, condition, mortality, withdrawal, NAV)

**Stage verdict: Not verifiable** without a dispatcher run. Source-derived costs and gates are verified; technical support and economic viability are reported separately, and **no claim of seed-1 or persona profitability is made**. All cost/gate statements are **source-verified**; runtime outcomes are **not re-probed**.

## Evidence matrix

| Gate | Status | Exact source symbol | Evidence class | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | stages 2–6 | source-verified | All cost-bearing actions are exposed as `manage_herd_work`/`refuel_generator`/`manage_livestock` etc. |
| Reachable | Pass | stage gates | source-verified | Cash checks on booking (`INSUFFICIENT_FUNDS`) and refuel; operator/domain/phase gates. |
| Executed | Partial | `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`, `#runWeighSession`, `#runDrenchDecision` | source-verified | Cost posts at booking; weigh/drench apply state; drench effect is cosmetic (HWM-04). |
| Effective | Partial | `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`; `src/farmbench/engine/livestock-processing.ts#processingPayroll`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/scoring.ts#computeNav` | source-verified | Real weight reaches cull/processor value; withdrawal blocks sales; drench does not improve health (HWM-04). |
| Observable and recoverable | Pass | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#profitAndLossCents`, `#balanceSheetCents` | source-verified | Ledger-derived statements and herd-work view available to the agent. |
| Settled and durable | Pass | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/scoring.ts#computeNav` | source-verified | Balanced postings, once-keys for overtime, invariants after tick/phase/year, NAV holding + liquidation bases. |
| Repeatable and economical | Not verifiable | `src/farmbench/season/attempt.ts#runAttempt`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` | not re-probed | No 365-day run executed by operator instruction; only one crop year fits the horizon, so no true year-boundary crossover. |

## Source-derived arithmetic (source-verified, not a runtime outcome)

| Item | Value | Source |
| --- | --- | --- |
| Hoof-trim session | 3,000¢, 4 h | `HERD_WORK_KINDS.hoof_trim` |
| Weigh session | 1,500¢, 2 h | `HERD_WORK_KINDS.weigh` |
| Drench session | 2,000¢, 3 h | `HERD_WORK_KINDS.drench` |
| One full three-session muster | 6,500¢ booked, 9 h crew | sum of the above (source arithmetic) |
| Chore overtime | `loadedWageCentsPerHour() * 2` per chore beyond 8/herd/phase, once-keyed | `herdChoreOvertimeCostCents`, `recordDirectHerdChore` |
| Generator refuel | `fuelDeliveryCostCents(litres)` debited to `fuel_expense` | `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` |
| Outage fuel | `fuelDeliveryCostCents(litres)` debited to `utilities` per carried night | `src/farmbench/engine/power-system.ts#advancePowerNight` |
| Drench chemical | no inventory debit in either drench path | `runDrenchDecision`; `registry-livestock-parasites.ts#drench` |
| Withdrawal | `TREATMENT_PRODUCT_RULES[product].defaultWithdrawalTicks` (wormer/antibiotic 48, antibiotic-la 72, mastitis 96, sedative 120); 56 fallback unreachable | `runDrenchDecision:539` |
| Efficacy ceiling | `max(0, 1 - 0.1*excursions)`; 10 excursions → 0 | `vaccine-efficacy.ts#vaccineEfficacy` |
| Species cull baselines | dairy/beef 600 kg, feedlot 500, sheep 80, swine 100, poultry 2 | `DEFAULT_CULL_WEIGHT_KG` |

## Complete trace

**Public tool/action and exact schema (source-verified).** Stages 2–6 cover all cost-bearing actions. No `manage_fridge`, no caller price/weight/FEC override that settles value: `sell_spot` ignores caller `priceCents` (`src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_LINES`), `runWeighSession` ignores caller weight, `derivedFec` ignores caller FEC.

**Registration and availability predicate (source-verified).** Cash-gated booking, operator-gated handling, domain-gated tools, phase-locked dispatcher (`M/A/E` for herd work; night non-interactive).

**Handler / engine mutation (source-verified).** Booking debits `labor`, credits `cash`; weigh updates `avgWeightKg`/BCS; drench records treatment/resistance but not health (HWM-04); Night fridge and power passes post fuel only when a generator actually carries load.

**Scheduler/Night caller (source-verified).** `createLaborSystem` Night → herd-work fridge; `createFinanceSystem` Night → obligations/payroll/tax; `runNightAutomations` (scheduler) → power countdown. Order fixed in `src/farmbench/engine/systems.ts#standardSystemNames`.

**Persisted state and invariants (source-verified).** `assertStateInvariants` and split invariants (`state/invariants-extra.ts`, `invariants-livestock.ts`) check ledger balance, session bounds, treatment/withdrawal shapes, fridge bounds, resistance bounds. `postLedgerEntry` uses monotonic `POST-` sequence surviving replay.

**Observation/alert (source-verified).** Ledger statements, NAV breakdown, herd-work view, alerts, and drench/fridge readouts.

**Ledger/NAV settlement (source-verified).** `computeNav` includes livestock NAV lines, weaned-head premium, cash and liabilities; bankruptcy forces liquidation basis (`src/farmbench/README.md#Scoring`, `computeNav`). Herd-work costs are real `labor`/`fuel_expense` debits; no money is minted by any muster path (balanced postings, positive constants, no caller-controlled price).

**Exact source symbols (source-verified).** `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `accountBalanceCents`, `assertStateInvariants`, `assertHerdWorkState`, `computeNav`, `livestockNavValueCents`, `defaultCullPriceCentsPerHead`, `livestockSaleGate`, `withdrawalTicksRemaining`, `advancePowerNight`.

**Technical support result (source-verified).** A muster can be booked, weighed, trimmed, drenched, observed, settled, repeated and pruned; withdrawal and sale gates propagate; the cold chain is a live Night path. Two material effectiveness gaps (HWM-04, HWM-05) and one schema/prompt gap (HWM-03) prevent calling the tree fully functional.

**Economic viability result (not verifiable).** Session costs are positive and bounded; real weight reaches sale value; drench product is uncharged in both paths; withdrawal can block sales for 12–30 ticks. Whether a muster-day strategy can turn a profit on seed 1 (or any seed) requires a 365-day dispatcher run, which was not authorized. Generic reference-year profitability is not evidence for this persona.

**Related findings.** HWM-01 (cost timing), HWM-04/HWM-05 (effectiveness/compliance), HWM-06 (FEC timing), HWM-08 (withdrawal doc drift).
