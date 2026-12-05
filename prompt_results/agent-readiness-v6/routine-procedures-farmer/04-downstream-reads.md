# Stage 4 — Downstream reads

Verdict: **Partially functional**. Procedure records live-feed the welfare
index and (in two sale paths) realized price — RP-01 confirmed resolved — but
`followUpDueDay` has no reader or alert (RP-02, confirmed), the sale-gate
multiplier field is dead, and the score’s window ignores `yearIndex`.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| Welfare index | engine internal | `herdWelfare` → `husbandryProcedureScore` | none (derived each read) | n/a | reads `herd.procedures` | `procedureScore`, points ±3 in 0–100 index | premium via buyer paths | `engine/livestock-welfare.ts:198-207,234-240`; `engine/routine-husbandry.ts:187-196` | Partial |
| Sale pricing (cull quote + live-head) | registry-livestock paths | `procedureAdjustedSaleCents × procedureSaleMultiplier` | price only | n/a | reads records | quote/result price | proceeds at sale | `tools/livestock/registry-livestock.ts:2480-2483,2645-2648`; `engine/livestock-sale-gate.ts:145-154` | Pass (RP-01) |
| Sale gate field | gate return type | `livestockSaleGate` base | none | n/a | — | `procedureMultiplier` published on gate result | **no reader** (grep: decl+write only) | `engine/livestock-sale-gate.ts:312,434-437` | Partial — dead field |
| Follow-up due | engine record field | — | written on complication | **none** | `followUpDueDay = day+14` | **no alert/read** (grep: decl+write only) | none | `engine/routine-husbandry.ts:20,294-300` | **Not functional — RP-02** |
| Certification evidence | engine | `certificationEvidenceCorroborated` | none | n/a | matches procedure year/day | cert readiness | premium path | `engine/certifications.ts:480-485` | Pass |

## Trace

- Score (`husbandryProcedureScore:187-196`): recent = `day - record.day <= 365`
  (day-of-year only, `yearIndex` ignored); raw `0.5 + clean×0.05 − compl×0.12`
  clamped [0,1]. Within one crop year all records count (intended). Across
  year rollover a record from day 10 last year still counts at day 20 this
  year (diff 10) though age is 375d — expiry window is calendar-modular, not
  rolling (Low within a single 365-day run; RP-G3).
- Welfare consumer: `procedurePoints = round((score−0.5)×6)` ∈ [−3,+3] added
  to the derived index (`livestock-welfare.ts:199-207`); floor/premium read
  the same index. Live consumer ✓ (not stored-only).
- Sale consumers: exactly two `procedureAdjustedSaleCents` call sites
  (registry-livestock:2480 cull quote, 2645 live-head) recompute from
  `herd.procedures` — RP-01 resolved as prompt note states. Grep-verified no
  other call site in `src/`: depth auction/processor and `sell_product`
  pricing do not apply the multiplier (absence of call site is the evidence;
  whether design intends all outlets is recorded as RP-G4 friction).
  Gate’s own `procedureMultiplier` (sale-gate:434) has no reader — outlets
  recompute instead of consuming gate truth.
- **RP-02 (Medium, confirmed):** `followUpDueDay` appears exactly twice in
  `src/` — declaration (routine-husbandry:20) and write (296). No observation
  alert, status field, Night pass, or enabling tool reads it. Complication
  follow-up exists only as the 14-day withdrawal treatment (stage 6), which
  **is** consumed by sale gates — the due-day itself is dead.
- Invariants (`invariants-extra.ts:558-572`): cap 20 + procedure-id validity +
  day range checked; **no duplicate-id / sequence-monotonicity check** —
  PROC-id uniqueness rests solely on the writer’s sequence scan (RP-03b Low).

## Gates

Effective: Partial (welfare + 2 price paths live; follow-up dead; gate field dead).
Observable: Partial (score/multiplier published; history/follow-up not, stage 1).
