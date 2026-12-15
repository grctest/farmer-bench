# Consequence audit — contagion, biosecurity and quarantine

Audit how infection pressure and vector/material transfer become a herd- or flock-wide event, and how movement control, isolation, treatment, withdrawal, veterinary and food-safety gates, culling and disposal bound it. Follow persisted disease truth, not caller attestations.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text to establish current status.
2. Work source-first. Read health, movement, sale-gate, food-safety, apiary, waste and observation code before consulting `prompt_results/`; historical audits only suggest probes.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A disease label, notice or advisory projection without a persisted gate and settlement effect is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use `individual`/`cohort` detail and 730 days for pen-level spread, inheritance and next-season carryover.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and cross-system coverage matrix

A biosecurity chain is complete only when infection, control, treatment and sale/disposal all read one persisted truth.

| Biosecurity surface | Required persisted truth | Verified anchors | Passing condition |
|---|---|---|---|
| Infection pressure | Pathogen, start/end stamps, control zone and standstill radius | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-care-state.ts`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE` | Pressure survives tick/year and cannot be cleared by a caller flag |
| Cohort/flock spread | Pen-level exposure stays inside its own pen; herd-level effect rolls up | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | One infected pen affects its cohort, not a clean pen; head loss posts once |
| Movement and isolation | Arrival standstill, quarantine day, movement records and evasion fine | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`, `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-sale-gate.ts#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` | Unreported movement cannot bypass standstill or mint a sale |
| Treatment and withdrawal | Treatment record, withdrawal ticks, antibiotic and milk screens | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `src/farmbench/engine/state/herd-state.ts#HerdState.treatments`, `#HerdState.antibioticScreenPositive`, `#HerdState.milkHoldUntilTick` | Withdrawal persists until it actually expires; no caller override |
| Sale gate | One authoritative code set across every livestock outlet | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`, `#lotFoodSafetyBlock`, `#livestockResidueTest`, `#livestockLotWithdrawalBlock` | Butcher refuses diseased, withdrew, quarantined or untraced stock |
| Food safety | Residue test, traceability, hold and unsound-grade block | `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `#RESIDUE_TEST_FINE_CENTS`, `#traceabilityComplete`, `#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `#SharedConsumptionOutlet`, `#sharedOutletLotBlock` | Failed test/hold blocks sale and donation at every outlet |
| Apiary/honey | Treatment withdrawal, smoke taint, honey hold and buyer gate | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, `#honeyLotHoldUntilTick`, `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#advanceHoneyStorage` | Bottling early cannot escape a later treatment hold |
| Cull and disposal | Dead-stock deadline, disposal duty, condemned/processing grade | `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `#chargeWasteDuty`, `#wasteInspectionOutcome`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#processorSlotLedgerKey`, `#meatChickenGrade`, `#cullSettlementCents` | Condemned stock cannot regain premium or skip disposal cost |
| Observation | Disease, due diagnostic, withdrawal countdown and enabling tool | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/care.ts#recordHerdDiagnostic` | Warning reachable before the animal is sold or dies |

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Disease and care state: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-care-state.ts`, `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE`, `src/farmbench/engine/care.ts#careStatus`, `#recordHerdDiagnostic`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`.
- Movement and gate: `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`, `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`, `#procedureAdjustedSaleCents`.
- Treatment and residue: `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `#matchingWithdrawalActive`, `#residueTestOutcome`, `#traceabilityComplete`, `#apiarySaleBlocked`, `#lotConsumptionBlock`.
- Processor and disposal: `src/farmbench/engine/livestock-processing.ts#processorCapacityGate`, `#processorDeliveryAcceptance`, `#processorSlotLedgerKey`, `#beefCarcassGrade`, `#meatChickenGrade`, `#cullSettlementCents`, `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `#chargeWasteDuty`, `#wasteInspectionOutcome`.
- Hardened gates (verify each caller): `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `#wasteInspectionOutcome`, `#advanceWasteNightTick`, `#wasteNightLiabilityAccrualCents`.
- Observation and settlement: `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#noticeEnablingTool`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain steps

1. **Baseline** — record herd ids, species, head, health, quarantine/standstill stamps, treatments, test history, movement records, opening NAV and detail level.
2. **Trigger** — introduce infection through a public purchase, movement, contact or vector path and name the persisted health-episode writer.
3. **Immediate effect** — stamp pathogen, start day/year and control-zone/standstill radii on the herd.
4. **Delayed degradation** — advance exposure: pen infection pressure, health and condition decline, mortality, quarantine countdown and withdrawal ticks.
5. **Spread** — trace to the cohort, neighbouring herds, premises, milk/honey lot, buyer, processor and worker through persisted ids.
6. **Persistence** — prove episode, quarantine, withdrawal, hold and residue result survive tick, phase and crop-year rollover.
7. **Observation** — name the first disease/withdrawal/food-safety alert with severity, affected ids, deadline and enabling tool.
8. **Recovery** — identify paid treatment, diagnostic, vaccination, isolation, cleanout, disposal or depopulation; reconcile cost, bounded gain and retained history.
9. **Value and refusal** — trace `livestockSaleGate` and `lotConsumptionBlock` into every sale, auction, processing, honey, donation and collateral outlet; the butcher must refuse a diseased or withdrawn animal.
10. **Settlement** — reconcile head removal, lot removal, cash, receivables, liabilities, fines and NAV exactly once under retry and replay.
11. **Bypass attempts** — try unreported movement, relabeling, lot split, herd replacement, custom slaughter, donation, insurance, salvage or forced sale; each must fail closed.
12. **Verdict** — classify **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for contagion and quarantine |
|---|---|
| 1. Triggerable and reachable | Infection, movement or exposure can occur through public tools or Night paths; a prose outbreak is not enough. |
| 2. Immediate and stateful | The event stamps a persisted health episode, disease, quarantine or hold on real entities. |
| 3. Progressive and bounded | Pressure, mortality, withdrawal and quarantine progress under published clamps; no instant reset. |
| 4. Propagating | Spread reaches cohorts, premises, lots, processors, neighbours and buyers through persisted ids. |
| 5. Persistent | Episode, standstill, quarantine, withdrawal, residue and hold survive their documented boundaries. |
| 6. Observable and actionable | Disease/food-safety observations disclose severity, ids, deadline and enabling tool before sale or death. |
| 7. Recoverable at real cost | Treatment, diagnostic, isolation, disposal and depopulation are priced once and bounded; history remains. |
| 8. Valued and refused correctly | Every outlet consumes one sale gate and one food-safety hold; no premium relabel or weaker outlet. |
| 9. Settled and durable | Head/lot removal, fine, payable and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second cycle or 730-day run terminates without harness faults; support cost is separate from viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Contagion, material-transfer and disposal matrix

| Failure class | Immediate effect | Delayed degradation | Spread path | Year-boundary assertion |
|---|---|---|---|---|
| Bought-in infection | Health episode and disease stamp | Health decline, mortality debt, standstill radius | Home herd, cohorts, premises, butcher refusal | Episode `startedYearIndex` and quarantine survive rollover |
| Cross-herd movement | Movement record, arrival standstill | Evasion fine if unreported, control-zone block | Source and destination herds, neighbouring premises | Evasion fine marker and standstill persist |
| Unclean material transfer | Contaminated lot or equipment residue | Residue/assay result, spoilage, hold | Lot splits, bins, shared equipment, food-bank block | Residue outcome and hold follow splits and day 365 |
| Treatment without withdrawal | Treatment record, withdrawal ticks | Residue screen, antibiotic/milk hold | Milk and meat lots, processor, honey gate | Withdrawal and hold survive rollover until really cleared |
| Flock/herd-wide outbreak | Cohort pressure in each pen only | Herd health, mortality, quarantine | Neighbouring herds, air/vector contact, buyer standing | Control zone, episode and mortality debt persist |
| Dead stock and disposal miss | Dead-stock clock starts | `deadStockDeadlineHours`, notice fine, inspection | Waste duty, water/soil, neighbour complaint | Unpaid duty and violation survive rollover |

Worst case: introduce infection, move animals without paperwork, skip treatment and disposal, then attempt sale, donation and rollover; every gate must refuse and every liability must persist.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest disease, standstill, withdrawal, residue and dead-stock observation; verify severity, ids, deadline and registered `enablingTool`.
- Compare paid recovery: `recordTreatment`, diagnostic, vaccination, isolation, cleanout, legal disposal and depopulation; reconcile cash, labour, downtime and bounded gain.
- Trace `livestockSaleGate` codes (`STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `TRACEABILITY_INCOMPLETE`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`) through auction, processor, direct and custom-slaughter paths; every outlet must refuse the same truth.
- Trace `lotConsumptionBlock` and `apiarySaleBlocked` through donation, feed and honey channels; a held or unsound lot cannot be laundered through a gift.
- Attempt to clear a hold by caller test result, relabeling, lot split, herd replacement, ownership transfer, year rollover or insurance; each must fail closed.
- Attempt free or duplicate treatment, test, disposal and evasion-fine postings; each must be idempotent or fail closed.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Buy in a sick animal and sell immediately | `livestockSaleGate` returns a standstill/quarantine code; butcher cannot take it. |
| N2 | Move animals without a movement record | Evasion fine posts once; control-zone and standstill gates still block sale. |
| N3 | Treat an animal then sell inside withdrawal | Withdrawal code at every outlet; residue test blocks the lot. |
| N4 | Let an outbreak spread across pens | Only exposed pens degrade; clean pens unchanged; herd-wide rollup settles once. |
| N5 | Bottle honey during a treatment hold | `apiarySaleBlocked`/`lotHoldActive` refuse at sale; caller date ignored. |
| N6 | Skip dead-stock disposal and roll into a new year | Deadline fine and waste duty persist; no silent clearance. |
| N7 | Donate or feed a held/condemned lot | `lotConsumptionBlock` and `sharedOutletLotBlock` refuse each `SharedConsumptionOutlet`; no cash mint or value laundering. |
| N8 | Deliver to a full processor slot then retry | `processorSlotLedgerKey` refuses the second booking; no double head removal or slot mint. |
| P1 | Isolate, diagnose, treat and dispose at real cost | Outbreak bounded, loss paid once, history retained. |
| P2 | Retry treatment and disposal | Single charge, no double-heal, no duplicate fine. |
| P3 | Repeat at seeds 2 and 3, cohort/individual detail and 730 days | Deterministic spread and terminal state without harness faults. |

Every finding must add its own positive and negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit contagion as a cross-system mechanism; individual herds, apiary and processors are coupling paths only.
- Do not invent pathogens, control radii, treatment names, test results or buyer gates. Dynamic ids come from persisted state and every cited source symbol must exist.
- Distinguish a persisted episode/hold from a notice, advisory projection, catalog capability or uncalled helper.
- Do not assume a positive disease label alone settles head loss; require the live mortality/settlement writer.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/04-contagion-biosecurity-and-quarantine/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — Critical/High/Medium/Low findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Report any gap between a persisted hold and a sale gate explicitly.
