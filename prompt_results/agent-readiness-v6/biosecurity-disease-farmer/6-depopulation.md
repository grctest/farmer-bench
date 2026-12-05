# Stage 6 — Depopulation

Gate verdict: **Partially functional** (source-verified). Authorization, value removal, and 50% indemnity posting are real and once-per-head; provenance of the underlying order is caller-creatable (BF-A) and no disposal obligation is left behind.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=depopulate|depopulation|depopulation_order` M/A/E, args `head|headCount`, `reason` | followups `:1410-1412` | `depopulateFollowup`→`depopulationPlan`→`removeHeadAndValue(status:'culled')` | head/value removed; herd spliced at 0 | none (sync) | remaining herd keeps `disease` standstill | `DEPOPULATION_ORDER` notice | indemnity debit `cash`/credit `gov_payments` 50% | `registry-livestock-followups.ts:519-610`; `engine/livestock-reportable.ts:329-381 depopulationPlan` | source-verified | Executed/Settled~ |

## Trace

- Authorization (`depopulationPlan:334-351`): requires active standstill **and** reportable **and** `notifiableClassificationFor(herd)!==null`, plus calibrated HPAI-poultry depopulate flag; non-empty `reason` required. It does **not** require the standstill to have come from a live outbreak — any persisted notifiable disease qualifies, including caller-created orders (BF-A) and natural `respiratory` infections (severity 0.3, 14d) — depopulating a scouring/respiratory herd at 50% is source-legal.
- Indemnity: `DEPOPULATION_INDEMNITY_RATE=0.5` × `valueRemovedCents` from `removeHeadAndValue` (`:369-377`); caller `indemnityRate` ignored+echoed (`followups:604-606`) ✓ prompt requirement holds. Posting: cash debit/gov_payments credit, `finance.cashCents` from ledger balance ✓. Repeat calls: head already removed, so each head paid at most once across calls (valueRemoved recomputed on remaining herd) — no mint beyond 50% of book per head.
- **Head default hazard (BF-C):** handler passes `numberArg(input,'head', numberArg(input,'headCount',0))` (`:527`); plan treats non-safe-integer/≤0 `headCount` as **whole herd** (`livestock-reportable.ts:363-368`) and clamps overstated counts to herd head. Omitting `head` depopulates everything — surprising, though indemnity maths stays consistent.
- Remaining-herd effects: individuals removed via `removeHeadAndValue` (status culled); treatments/movements of remaining herd untouched; no `death` movement appended for depopulated head (contrast predation kills, orphan losses), so disposal clocks/deadstock gates never see these carcasses.
- **Disposal obligation: none created** — no disposal method/cost/deadline state, no `manage_predation dispose` prerequisite, no Night compounding hook. Prompt's "any disposal obligation left behind" answer: none in source.
- Splice at zero head removes herd entirely (premises/disease gone with it); partial depopulation leaves standstill active for remainder ✓.

## Gate assessment
Exposed ✓ aliases, Executed ✓, Effective ~ (BF-A provenance), Settled ✓ once-per-head, Observable ✓ notice+payload incl. `indemnityRate:0.5` constant echoed, Recoverable — (irreversible by design; no undo tool in scope).
