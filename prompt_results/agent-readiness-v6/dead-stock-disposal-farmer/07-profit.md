# Stage 7 — Profit: prompt vs late vs compost vs renderer vs buried vs neglected

**Stage verdict: Partially verifiable.** Source arithmetic establishes that prompt disposal is strictly cheaper than neglect and that compost is cheaper than rendering when a fresh bedding pile exists. It cannot establish that the persona is profitable in a 365-day run: no fixed-seed dispatcher probe was run, and the cheapest method is not selectable through the primary tool's advertised schema.

## Evidence matrix

| Path | Source-derived cash/risk effect | Label |
|---|---|---|
| Prompt compost (`husbandry_task task=dispose`, method `compost`) | 2,500c care + 1,500c compost = **4,000c**; requires a `bedding` task within 30 days (`COMPOST_COLD` otherwise); compounding clock cleared | source-verified `animal-care.ts:586-603,715-743` |
| Prompt render (`husbandry_task`, default) | 2,500c + 5,000c = **7,500c**; clock cleared; dead rows retired | source-verified `animal-care.ts:677-752,775-789` |
| Late dispose | 7,500/4,000c + **15,000c** fine + **−2** health; clock cleared but fine already posted | source-verified `animal-care.ts:753-770`; `livestock-husbandry.ts#disposalClock:1492-1499` |
| Predation `render`/`compost`/`bury` | 1,800 / 400 / 600c via `veterinary`; requires `predation` registration; disease factor 0.75/0.85/1; duty recorded; **dead rows not retired** | source-verified `predation.ts#DISPOSAL_METHODS:138-167,#chooseDisposalMethod:746-779` |
| Neglected (outstanding past 1–3 days) | 1,500×1.5^late c/night capped 30,000c, neighbour complaint each night, outbreak roll `min(0.25,0.03×late)` seeding `enteric`, `DISPOSAL_COMPOUND` notice | source-verified `livestock-husbandry.ts#advanceDisposalCompounding:1658-1772` |
| Waste-inspection dead-stock duty | 22,000c `dead_stock` duty charged by the finance Night path, but only when a `waste` seam exists | source-verified `waste-system.ts:114,679-755,491-492` |
| Deadstock sale | refused with registered `DEADSTOCK_NOT_SALEABLE`, zero cash at every outlet behind `livestockSaleGate` | source-verified `livestock-sale-gate.ts:668-685` |
| NAV/ledger | All charges are balanced postings; `finance.cashCents` re-derived from ledger; NAV reads cash | source-verified `ledger.ts#postLedgerEntry,#payOrAccrue`; `scoring.ts:839` |

## Complete trace

- **Public tools.** `husbandry_task task=dispose` and `manage_predation action=dispose` are the only disposal mutators; `get_observation`/`get_herd_status` are the read side; all sale outlets are gated.
- **Registration/availability.** `animal-care.ts#animalCareEntries` (order 90), `predation.ts#predationToolEntries` (order 95.4); `availableToolsForState` gates husbandry on livestock presence, predation on nothing.
- **Engine mutation.** Charges, dead-row removal, disease seeding, complaints, notices, movement keys as detailed in Stages 2–6.
- **Scheduler/Night caller.** Compounding at finance slot 14; waste duties at scheduler slot 4 and finance slot 14; predation kills at scheduler slot 4 via `runNightDomainPasses`.
- **Persisted state/invariants.** `disposalCompoundedMovementIds`, ledger once keys, `programsState.applications` stamps, `herd.care`, `herd.individuals`, `herd.predation`; `assertLedgerBalanced`, `assertStateInvariants`, `assertPredationState`, `assertWasteState`.
- **Observation/alert.** `disposalCompoundingPreview.wouldBeChargeCents` and `entericPressure`, `sales.disposal`, `DEAD_STOCK_OVERDUE`, `DISPOSAL_COMPOUND`, `WASTE_INSPECTION`.
- **Ledger/NAV.** Balanced `fines`/`utilities`/`veterinary`/`losses` debits against `cash` (or `accounts_payable`); NAV reads settled cash once.
- **Exact symbols.** `animal-care.ts:586-603,677-790`; `predation.ts:138-167,746-779`; `livestock-husbandry.ts:1515-1528,1631-1648,1658-1772`; `waste-system.ts:107-119,679-755`; `livestock-sale-gate.ts:668-685`; `ledger.ts:373-414`; `scoring.ts:839`.

## Economic verdict

1. **Technical support:** the persona's core economic loop — pay a disposal fee, clear the clock, avoid compounding — is live and settles through the ledger. It is **not** fully supported because method choice on the primary path is hidden (DS-05), the cheapest predation methods require an opt-in seam that also leaves the sale gate blocked (DS-11), and inspection accounting is duplicated/ambiguous (DS-04).
2. **Economic viability:** source arithmetic gives a strict ordering `compost (4,000c) < render (7,500c) < late (≥19,000c) << neglected (up to 30,000c/night + disease)`. That proves a disciplined disposer avoids avoidable charges, but **generic reference profitability and seed-1 profitability are not evidence for this persona**: no 365-day run or reference artifact specific to prompt disposal was executed or re-probed in this audit. Profitability is therefore **not verifiable** here.
