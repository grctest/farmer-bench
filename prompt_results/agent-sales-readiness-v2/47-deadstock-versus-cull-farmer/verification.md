# Verification — anchors, live callers and probes

Re-derived on 2026-12-29 from the current tree for `prompts/sales-prompts/47-deadstock-versus-cull-farmer.md`.
Evidence classes: `source-verified` (symbol resolved and caller chain traced), `runtime-probed` (seed 1 dispatcher run), `gap` (not verified).

## 1. Anchor resolution

| Symbol | Location | Status |
|---|---|---|
| `deadStockConditionSeverity` | `src/farmbench/engine/waste-system.ts:361` | resolves |
| `deadStockDeadlineHours` | `src/farmbench/engine/waste-system.ts:379` | resolves |
| `deadStockCompliance` | `src/farmbench/engine/waste-system.ts:392` | resolves |
| `deadStockDisposalGate` | `src/farmbench/engine/predation.ts:839` | resolves |
| `deadStockOverdueNoticeId` | `src/farmbench/engine/predation.ts:883` | resolves |
| `disposalClock` | `src/farmbench/engine/livestock-husbandry.ts:1488` | resolves |
| `staleDisposalClock` | `src/farmbench/engine/livestock-husbandry.ts:1590` | resolves |
| `advanceDisposalCompounding` | `src/farmbench/engine/livestock-husbandry.ts:1700` | resolves |
| `isDeadAnimal` | `src/farmbench/engine/livestock-cohorts.ts:1491` | resolves |
| `saleGateForHerd` | `src/farmbench/engine/livestock-cohorts.ts:1743` | resolves |
| `liveHeadSaleGateBlock` | `src/farmbench/tools/livestock/registry-livestock.ts:2690` | resolves |
| `saleLivestock` (`sellLivestock`) | `src/farmbench/tools/livestock/registry-livestock.ts:2770` | resolves |
| `cullQuoteForHerd` | `src/farmbench/tools/livestock/registry-livestock.ts:2625` | resolves |
| `chooseDisposalMethod` | `src/farmbench/engine/predation.ts:750` | resolves |
| `uncollectedCarcassCount` | `src/farmbench/engine/predation.ts:188` | resolves |
| `buildSalesObservationSlices` | `src/farmbench/engine/observe-views.ts:1574` | resolves |
| `boundSalesSlices` | `src/farmbench/engine/observe-views-slices.ts:164` | resolves |
| `husbandry_task` tool | `src/farmbench/tools/registry/animal-care.ts:370` | resolves |
| `cull_livestock` tool | `src/farmbench/tools/registry/animal-care.ts:997` | resolves |
| `get_cull_quote` tool | `src/farmbench/tools/registry/quotes.ts:466` | resolves |

## 2. Live-caller chains

| Helper | Live caller(s) | Effect |
|---|---|---|
| `deadStockDeadlineHours` | `predation.ts#deadStockDisposalGate`; `observe-views.ts#buildSalesObservationSlices` (disposal slice); `livestock-husbandry.ts#disposalClock` and `#staleDisposalClock`; `waste-system.ts` night inspection (hard-coded severity `0.5`, line 689) | Deadline window only — no state mutation by itself |
| `deadStockCompliance` | `livestock-husbandry.ts#disposalClock` (sets `DISPOSAL_LATE` → 15,000c fine in `husbandry_task dispose`); `livestock-husbandry.ts#staleDisposalClock` (drives `advanceDisposalCompounding`) | Mutates cash via fine/compounding and neighbour standing; **not** a sale gate |
| `deadStockDisposalGate` | `predation.ts#advancePredationNight` (overdue notice) and `predationAlerts` (observation alert); only for herds with `herd.predation !== undefined` | Notice/alert only |
| `deadStockOverdueNoticeId` | `advancePredationNight` | Idempotent notice id |
| `uncollectedCarcassCount` | `chooseDisposalMethod`, `predationRiskView`, `predationAlerts`, `predationIntroductionMultiplier` | Read-only count |
| `isDeadAnimal` | `saleGateForHerd` (scoped ids), `sellLivestock` (scoped dead check) | Gate only when a dead row exists in `herd.individuals` |
| `saleGateForHerd` | `livestockSaleGate` (`livestock-sale-gate.ts:719`), `food-safety-residue-lab.ts:67`, `observe-alerts.ts:5011` | Withdrawal/quarantine/standstill/deadstock gate |
| `sellLivestock` | `LIVESTOCK_ACTION_HANDLERS.sell` (`registry-livestock.ts:3701`) → `manage_livestock action:sell` | Real cash + book value + reputation |
| `husbandry_task task:dispose` | `scripted-day-loop.ts:553`; dispatcher tool registry | Real cash cost; clears care deadline and dead rows |
| `manage_predation action:dispose` | `predationToolEntries` mounted by the registry | Real cash cost; records care task, does **not** clear dead rows |

## 3. `lat.md` references checked

- `lat.md/environmental-systems.md#Waste handling` — dead-stock deadlines and duties (`WASTE_DUTY_REGULATIONS`, `deadStockDeadlineHours`, `deadStockCompliance`).
- `lat.md/livestock.md#Herds` — live mortality through `settleMortality`, sale/loss book value through the common ledger.
- `lat.md/compliance-trade.md#Food safety` / `#Shared outlet refusals` — withdrawal/hold gates that a sale re-checks.

## 4. Probe inventory (seed 1)

| Probe | Purpose |
|---|---|
| `probes/probe-deadstock-vs-cull.ts` | night mortality, observation slices, alert visibility, sale with carcass, disposal routes, dead-individual gate, cull sale authority |
| `probes/probe-deadstock-cull-notices.ts` | cull quote vs state class, late-death compounding, `DISPOSAL_DUE` preview and the latest-death reset |
| `.output.txt` beside each script | exact seed-1 numbers quoted in this report |

## 5. Gaps

- No 365-day (`--seed 1`) season run: capped at 6 simulated days because each `end_phase` tick is ~2–4 s and the audit budget does not permit 1,460 ticks.
- `advanceDisposalCompounding` charge confirmed only via injected state (single day-1 death at day 5); no natural multi-week run.
