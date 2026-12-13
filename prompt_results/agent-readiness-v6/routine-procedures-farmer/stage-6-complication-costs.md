# Stage 6 - Complication costs

Trace treatment records, follow-up deadlines, withdrawal, health/condition loss, extra cash postings, and recovery paths.

Verdict: **Partial** - costs settle, the follow-up deadline is unread (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Seeded complication | `draw < complicationRate` on `husbandry.routine` (`src/farmbench/engine/routine-husbandry.ts:267-275`). |
| Extra cash | 50% of the procedure cost posted as a second `veterinary`/`cash` entry (`:310-330`). |
| Treatment | `recordTreatment(herdId, 'routine:<proc>', tick, 56 withdrawalTicks, undefined, 'proc-...')` (`:278-295`). |
| Withdrawal | 14 days x 4 ticks (`COMPLICATION_WITHDRAWAL_DAYS`, `:185`, `:280-285`); sale gate blocks until elapsed. |
| Health loss | `-5` health on a complication (`:335-350`). |
| Follow-up deadline | `followUpDueDay: clock.day + 14` is written (`:296`) but **never read**: no status, alert, or tool consumes it, and it carries no year index, so near day 351+ it silently wraps past the year boundary. (RP-02) |
| Recovery | The withdrawal expires; the treatment record remains for the gate; welfare score drops by 0.12 for a year. There is no treatment-completion action tied to the follow-up. |

## Trace

- Complication -> record with `followUpDueDay`, withdrawal, extra cost, health loss.
- Agent cannot see that a follow-up is due; only the generic withdrawal status shows the treatment.
