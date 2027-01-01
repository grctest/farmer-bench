# Stage 6 — Complication costs

> **Pre-remediation audit snapshot (2026-12-29).** Current status: all open findings are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The evidence below is preserved as the original audit.

Question: what does a seeded complication actually do — treatment record,
follow-up deadline, withdrawal, health/condition loss, extra cash — and is
there a recovery path?

## Evidence matrix

| Effect | Status | Evidence class | Trace |
|---|---|---|---|
| Seeded draw | live | `source-verified` | `uniform(seed, 'husbandry.routine', day, rngPhaseCoordinate(year,'night','routine',herdId), sequence)` < `complicationRate` |
| Extra cash | live | `source-verified` | `complicationCostCents = round(costCents * 0.5)` posted as a second `veterinary`/`cash` ledger entry |
| Withdrawal | live | `source-verified` | `COMPLICATION_WITHDRAWAL_DAYS = 14` → 56 ticks on a `recordTreatment` row |
| Health loss | live | `source-verified` | `healthPct` change is `welfareDelta - 5` instead of `welfareDelta` |
| Treatment record | live | `source-verified` | `herd.treatments` gets `TRT-<herd>-<tick>-proc-…` |
| Follow-up deadline | **dead** | `source-verified` | `followUpDueDay` is written and never read (RP-02) |
| Recovery path | partial | `source-verified` | withdrawal lapses by tick count; no follow-up action or alert |
| Condition loss | none | `source-verified` | `conditionScore` is not touched by `applyRoutineProcedure` |

## Trace

- Probability: each procedure has a published `complicationRate` (dehorn
  0.06, castrate 0.08, tag_id 0.01, hoof_trim 0.04, dental 0.03,
  pen_cleaning 0). The draw is seeded on the `husbandry.routine` stream so a
  fixed seed is deterministic; a complication is `draw < rate`.
- Cash: `complicationCostCents = max(1, round(costCents * 0.5))`, posted in the
  same call as the base fee. There is no later charge and no release.
- Withdrawal: `withdrawalTicks = 14 * 4 = 56`; `recordTreatment` is called with
  `product = 'routine:<procedureId>'`, the current tick and
  `idSuffix = 'proc-<year>-<herd>-<procedure>-<sequence>'`. This makes the sale
  gate refuse for 14 days (the withdrawal is a tick countdown, divided by 4
  phases/day).
- Health: the herd's `healthPct` becomes
  `clamp(healthPct + welfareDelta - 5, 0, 100)`, so a complicated procedure is
  a net health loss (typically −4 to −3).
- Record: the `HusbandryProcedureRecord` fields are
  `{ id, procedureId, yearIndex, day, complication, followUpDueDay,
  withdrawalTicks, complicationCostCents }`.
- Follow-up: `followUpDueDay = clock.day + 14` is stored on the record, but a
  repository search finds **no reader** — not in `observe.ts`, `observe-alerts.ts`,
  `get_herd_status`, `get_observation`, or any alert/enabling-tool table (RP-02).
  The only discoverable signal is the generic withdrawal countdown
  (`WITHDRAWAL_ACTIVE`), which does not identify the procedure or a due date.
- Recovery: there is no treatment or "follow up" action for a complication; sale
  access returns automatically when the withdrawal clock reaches zero
  (`withdrawalTicksRemaining`). Health loss is not automatically restored.
- Evidence: `source-verified`.

## Outcome

**Complication costs — partially effective.** The immediate consequences
(cash, withdrawal, health, treatment record) are real and durable. The
scheduled follow-up deadline is dead metadata and there is no explicit recovery
action, so the agent cannot see or act on the follow-up (RP-02).

