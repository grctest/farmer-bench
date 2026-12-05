# 75 Stage 4 — Copper assessment and consequence

Verdict: **Partially functional** (source-verified). Assessment is pure and dose-dependent; committing books deaths/health/vet/withdrawal rather than refusing — but the same dose can be booked by multiple paths (MN-02) and Night adds a parallel hazard penalty (MN-03).

| Path | Entry | Assessment | Consequence | Ledger | File:symbol | Verdict |
|---|---|---|---|---|---|---|
| Read-only | `assess_copper_risk` (both surfaces, stage 1) | `assessCopperPoisoning`/`assessCopperRisk`: only sheep×`mineral-mix` (catalog Cu 160mg/kg, scope excludes sheep) poisons; severity=doseMg/head÷50 capped | none | none | `livestock-nutrition.ts:528-666` | MN-07 |
| Commit via minerals | `action=minerals` sheep+`mineral-mix` lot | dose from `quantityKg/head` | `applyCopperPoisoning`: deaths `floor(head×sev×0.2)`, health −(6+22sev), value pro-rata; group treatment (no individuals) or per-head stamps ≤100 | vet `5000+750×head` debit veterinary/credit cash, **no cash-sufficiency check** | `followups:689-778`; `nutrition:758-882` | MN-02/MN-05b |
| Commit via feed | `action=feed allowHazard:true` on mineral-mix lot | same assessment; without `allowHazard` → `PRECONDITION_FAILED/FEED_HAZARD_REFUSED` | same poisoning + `copperDoseStamps` key `(lot,year-day)` stamped | same vet posting, also unchecked | `registry-livestock.ts:683-756,906-913` | Stamp-aware (minerals path is not) |
| Night resolution | tick `night` only | `applyNightlyCopperDose`: sheep + feedLot mineral-mix + reserve>0, once per `(lot,year-day)` stamp | re-assesses with **total reserve kg** as quantity, re-applies deaths/health/stamps | none (comment: handler already billed) | `nutrition:909-961`; `livestock-tick.ts:1874-1888` | MN-02 |

Key arithmetic: `COPPER_TOXICITY_WITHDRAWAL_DAYS=28` (`98`), ticks `28×4=112` group / until-day stamps individual (`595-596,820-824`). `assessCopperRisk` band thresholds 0.25/0.5/0.75 with `sheep-mineral` recommendation only for exact `mineral-mix` (`645-666`). MN-02 concrete sequence: minerals dose (no stamp) → feed dose same lot/day (stamp absent → second deaths+vet) → Night (stamped → no third); or minerals dose after feed dose (minerals path never checks stamps → second). Night dose quantity is the whole reserve, and a new stamp key each day re-poisons while reserve persists (depleted only at daily-need rate by `applyMineralTick`).
