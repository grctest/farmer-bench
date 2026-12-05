# Stage 6 — Complication costs

Verdict: **Partially functional**. Complications charge an extra 50% fee,
dock health −5 net of welfare delta, and impose a real 14-day withdrawal;
but the affordability pre-check excludes the complication leg (cash can go
negative on an exact-funds call) and the follow-up deadline is never surfaced (RP-02).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| Complication draw + fee | engine (stage 3) | `applyRoutineProcedure` | health, treatment, record fields | withdrawal lapse by tick | `complicationCostCents`, `withdrawalTicks=56`, `followUpDueDay` | result boolean only | base + 50% complication posting | `engine/routine-husbandry.ts:266-329` | Partial — RP-G5 |
| Cash pre-check | engine | `if cashCents < costCents(base)` | — | — | — | `INSUFFICIENT_FUNDS` (base only) | complication leg unguarded | `engine/routine-husbandry.ts:259-265` | Partial |
| Recovery path | sale/health gates | treat/withdrawal lapse; no routine-specific cure tool | — | tick lapse | treatments expire by tick arithmetic | withdrawal remaining in herd status | none | `engine/livestock-health.ts:173-189` | Pass (passive) |

## Trace

- Draw: `uniform(seed,'husbandry.routine',day,phaseCoord,sequence) < rate`
  (routine:266-273) — seeded, sequence-keyed (retry same day blocked by
  handler duplicate check, so no re-roll farming within a day; next-day
  re-roll is a new paid procedure).
- Costs on complication: fee `round(base×0.5)` (274-276) posted as second
  balanced entry (311-329); health `delta −5` (338-346: tag_id net −5,
  dehorn net −4); withdrawal 14d×4=56 ticks via shared treatment (stage 5);
  record carries `complicationCostCents` + `followUpDueDay` (294-300).
- **Pre-check gap (RP-G5, Medium):** affordability test at 263-265 uses only
  base `costCents`. With cash exactly = base, both postings succeed and
  `finance.cashCents` (re-derived from ledger) goes negative by the
  complication leg — ledger still balances (cash negative ≠ unbalanced), but
  the `INSUFFICIENT_FUNDS` contract the agent was given is violated, and the
  handler result reports only base `costCents` (husbandry:1428-1433) so the
  agent cannot reconcile the extra debit from the tool response.
- Recovery: no `treat`-the-complication action specific to routines; lapse
  path is withdrawal expiry + health recovery through normal tick care.
  `followUpDueDay` (day+14) coincides with withdrawal expiry but is never
  read (RP-02, stage 4) — no alert at due day, no enabling tool named.
- Guard paths fail safely otherwise: under-skilled/unqualified/species/
  duplicate/insufficient(base) all return pre-posting codes with state
  unchanged (routine:227-265; handler:1405-1419).

## Gates

Executed ✓. Effective ✓ (health/withdrawal/cash all move). Settled: Partial
(RP-G5 negative-cash edge). Observable: Partial (result understates cost;
follow-up invisible). Repeatable ✓.
