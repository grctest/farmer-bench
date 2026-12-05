# 15 Stage 5 — Pivot C: exit or re-scope
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Exit tool | Registration | What it settles (source) | Orphans/gaps | Symbol | Verdict |
|---|---|---|---|---|---|
| `cancel_work_order` | scheduler.ts:483 | order → cancelled; sunk-cost accounting in carry-over (`sunkCostCents` autoResumeDecision carry-over.ts:647-650) | charges already posted stay posted (correct: sunk) | `cancel_work_order` | pass |
| `terminate_crop` | field-work.ts:554 | crop stand terminated via work-order fan-out incl. per-zone on zoned fields (lat tool-plumbing:49) | — | `createTerminateWorkOrder` | pass (source/lat) |
| `terminate_intercrop` | intercropping.ts (prompt-cited registry, lat tool-catalog:63) | companion planting terminated | exact lot settlement lines Not verifiable | `intercroppingToolEntries` | partial (registration+lat) |
| `terminate_land_enterprise` | land-enterprises.ts:67 | easement/hunting enrollment terminated | duty/fee lines Not verifiable beyond registration | `terminate_land_enterprise` | partial |
| `fire_worker` | labor.ts:1054 | worker removed; future wages stop | accrued wage settlement at Night via labor system (systems.ts:193) | `fire_worker` | pass |
| `sell_machine` | machinery.ts:1445 | lien guard `lienSaleGuard` machinery.ts:1471 (grep), auction settlement net of commission/transport (lat tool-plumbing:101), structures/machine removed | — | `sell_machine` | pass |
| `retire_enterprise target=apiary` | diversification.ts:645-698 | colonies+seams cleared; contracts mapped to settled/fulfilled 0 :687-693 | — | `retire_enterprise` | pass |
| `retire_enterprise target=energy` | :699-772 | decommission liability paid from payables/cash via ledger, structures removed, field energyUse stripped, unpaid remainder reported :764-770 | — | `retire_enterprise` | pass |
| **`retire_enterprise target=livestock`** | :665-676 | **only** `state.livestock=[]`; counts herds with head>0 for the reply | **inventory lots from herds, processor receivables, open work orders referencing herds, housing structures/`housingId`, and any herd-linked contracts are untouched — no ledger settlement, no sale. NAV keeps orphan lots while the enterprise is gone; domain deactivates (length 0) so the orphans become unreachable via livestock tools.** | `retire_enterprise` diversification.ts:665 | **F15-02 (Medium, still open)** |

Domain deactivation itself works: after clear, `activeDomains` drops livestock (active-domains.ts:13) and gated tools hide — but that also strands the orphan inventory (see F15-02 fix: settle like the energy branch).
