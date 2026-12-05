# Stage 5 — Vet interplay

Verdict: **Partially functional**. Routine complications share the one
treatment/withdrawal truth with vet/birth actions and all fees derive cash
from the freshly posted ledger; the handler’s reported `costCents` understates
complicated cases and no routine surface joins the vet tools’ read paths.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| Routine complication → `recordTreatment` | engine | `applyRoutineProcedure` | treatment `routine:<proc>`, withdrawal 56 ticks (14d), id `proc-<year>-<herd>-<proc>-<seq>` | withdrawal lapses by tick math | `herd.treatments[]` shared | herd-status withdrawal block; sale refusals | complication fee 50% of base | `engine/routine-husbandry.ts:277-287,311-329`; `engine/livestock-health.ts:142-170` | Pass |
| `call_vet` / `pregnancy_check` / `assist_birth` / `treat` | husbandry table | respective handlers | fees from ledger-derived cash (lat: vet fees post then cash re-derived) | n/a | same treatments/cash | results | balanced vet/cash entries | `registry-livestock-husbandry.ts:1564-1568` | Pass (shared seams) |
| Sale block on complication | shared gate | `checkLivestockSaleAllowed` / `livestockSaleGate` | refusal | n/a | treatments | `WITHDRAWAL_BLOCKED` + blocking id | zero payable | `engine/livestock-health.ts:199-243` | Pass |

## Trace

- One treatment authority: routine complications call the same
  `recordTreatment` (health:142-170, id `TRT-<herd>-<tick>-proc-...`) as
  `treat`/copper/vet paths; `withdrawalTicksRemaining` (173-181) and
  `checkLivestockSaleAllowed` (199-243) are peak-remaining across all
  courses. A complicated dehorn therefore blocks sale exactly like a vet
  treatment course — shared withdrawal truth ✓. Per-head scoping: routine
  treatments are whole-group (no `animalIds`), so one complication blocks
  the herd, not a cohort — consistent with per-head fee × herd head.
- Cash truth: routine engine re-derives `finance.cashCents =
  accountBalanceCents(ledger,'cash')` after posting (routine:352-355), and
  vet/birth handlers do the same (lat `livestock-systems#Routine procedures`;
  assist handler:895-898 read in 67 audit). Next-tick cash invariant holds
  by construction (source).
- Precision interplay (scoped out except direct contact):
  `assessTreatmentPrecision` gates vet `treat` dose/route (lat
  `livestock-husbandry`); routine complications do **not** pass through it —
  they are seeded outcomes, not precision failures, and correctly do not
  stamp precision-failure records that would trip clinical-sick derivation.
- Reporting gap: complication result returns only `complication:boolean` +
  base `costCents` (husbandry handler:1421-1436); the extra 50% fee and the
  14-day withdrawal end are in state but not in the tool result (stage 6).

## Gates

Executed ✓. Effective ✓ (shared withdrawal). Settled ✓ (ledger-derived cash).
Observable: Partial (result understates; state readable via herd status).
Repeatable ✓ (next-day procedures unaffected by outstanding withdrawal).
