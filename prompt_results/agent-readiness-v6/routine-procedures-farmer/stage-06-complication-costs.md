# Stage 6 — Complication costs

**Question (prompt §3.6):** Trace treatment records, follow-up deadlines, withdrawal, health/condition loss, extra cash postings, and recovery paths.

**Stage verdict: Partially functional.** Every economic consequence of a complication is live (extra charge, treatment/withdrawal, health loss, sale block). The *follow-up deadline* is the one dead branch: `followUpDueDay` is written but never read, alerted, or given an enabling tool (RP-02).

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | The complication result is returned by `manage_livestock` (`complication`, `costCents`) and withdrawal is published by `get_herd_status`. |
| Reachable | Pass | No hidden state: complication is seeded from `(seed, stream, day, coordinate, sequence)` and persisted. |
| Executed | Pass (static) | `applyRoutineProcedure` performs all branches on a single replacement state. |
| Effective | Pass for cash/health/withdrawal; **Fail** for follow-up deadline | `followUpDueDay` has no reader. |
| Observable & recoverable | Partial | Withdrawal countdown is observable; no follow-up deadline or enabling tool is observable. Sale recovery is the clock (withdrawal lapse) or a paid `treat` course. |
| Settled & durable | Pass | Extra charge is a balanced ledger posting; treatment persisted on herd; invariant caps records. |
| Repeatable | Pass | Sequence-keyed ids prevent replay collisions in normal flow; duplicate same-tick procedure refused upstream. |

## Complete trace

- **Seeded draw** — `routine-husbandry.ts:273-280`: `uniform(seed,'husbandry.routine',clock.day,rngPhaseCoordinate(clock.yearIndex,'night','routine',herdId),sequence)`; `complication = draw < procedure.complicationRate`. Rates: dehorn 0.06, castrate 0.08, tag_id 0.01, hoof_trim 0.04, dental 0.03, pen_cleaning 0. `RNG_STREAMS` includes `'husbandry.routine'` (`core/rng.ts:72`). **source-verified**
- **Extra cash posting** — `complicationCostCents = max(1, round(costCents*0.5))` (`routine-husbandry.ts:281-283`); second balanced `veterinary` debit / `cash` credit at L318-336; `finance.cashCents` re-derived at L355-363. **source-verified**
- **Treatment record** — `recordTreatment(herdId, 'routine:<procedureId>', clock.ticks, 56, undefined, 'proc-<year>-<herd>-<proc>-<seq>')` (L285-294) creates a whole-herd `TreatmentRecord` (no `animalIds`), appended at L342-344. `withdrawalTicks = COMPLICATION_WITHDRAWAL_DAYS*4 = 14*4 = 56` (L192,284). **source-verified**
- **Withdrawal gate** — `livestock-health.ts#withdrawalTicksRemaining (L176-184)`, `#checkLivestockSaleAllowed (L205-249)`, `#isWithdrawalComplete (L192-197)`; authoritative `livestock-sale-gate.ts#livestockSaleGate` returns `WITHDRAWAL_BLOCK` with `blockingTreatmentId`, remaining ticks and an enabling hint from `livestockSaleEnablingTool` (L130-136). **source-verified**
- **Health/condition loss** — `healthPct += procedure.welfareDelta - 5` on complication, clamped 0..100 (`routine-husbandry.ts:345-353`). Terminal herd NAV rescales on health/condition via `livestockNavValueCents` (scoring doc), so the health loss reaches NAV. **source-verified**
- **Follow-up deadline (dead)** — `followUpDueDay = clock.day + COMPLICATION_WITHDRAWAL_DAYS` written at `routine-husbandry.ts:303`; declared at L21. A repo-wide grep finds **only these two occurrences**: no observation field, no alert, no scheduled item, no `enablingTool`, and no tool reads it. → **RP-02**. **source-verified**
- **Recovery paths** — (a) clock: withdrawal lapses after 56 ticks and the sale block clears without further action; (b) `manage_livestock action:treat` records a precision-validated course (`registry-livestock-husbandry.ts:987-…`); (c) `manage_livestock action:call_vet` clears disease (`call-vet.ts:23-100`); (d) `manage_workforce action=certify` / `train_worker` for under-skilled operators (stage 2). None of these is *named by* the follow-up field. **source-verified**
- **Bounded history** — `MAX_PROCEDURES_PER_HERD = 20` (`routine-husbandry.ts:190`), invariant cap check at `invariants-extra.ts:597-611`; complication-only fields (`complicationCostCents`, `withdrawalTicks`) live on the record. **source-verified**

## Evidence matrix

| Claim | Class | Source symbol / line | Result |
|---|---|---|---|
| Complication draw is seeded and stream-registered | source-verified | `routine-husbandry.ts:273-280`; `core/rng.ts:72` | Confirmed |
| Extra 50% charge posted as balanced ledger entry | source-verified | `routine-husbandry.ts:281-283,318-336` | Confirmed |
| Complication writes a 56-tick whole-herd treatment | source-verified | `routine-husbandry.ts:284-294,342-344`; `livestock-health.ts:145-173` | Confirmed |
| Sale blocked until withdrawal lapses | source-verified | `livestock-health.ts:176-249`; `livestock-sale-gate.ts` | Confirmed |
| Health loss applied and NAV-relevant | source-verified | `routine-husbandry.ts:345-353`; `scoring.ts#livestockNavValueCents` | Confirmed |
| `followUpDueDay` has no reader/alert/enabling tool | source-verified | grep → only `routine-husbandry.ts:21,303` | Confirmed → RP-02 |
| Same-tick duplicate procedure refused non-destructively | source-verified | `registry-livestock-husbandry.ts:1405-1421` | Confirmed |

## Relevant findings

- RP-02 (Medium) — dead `followUpDueDay`; primary still-open item from the prior audit.
- RP-03 (Low) — record id/sequence invariant gap affects replay defense for complication records.
