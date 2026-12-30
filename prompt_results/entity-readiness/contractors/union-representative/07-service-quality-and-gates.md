# 07 — Service quality and gates

## Scope

Confirm the accuracy/bias draw is applied and a low roll degrades advice rather
than returning a perfect answer; verify wage/working-condition advice actually
feeds a labour cost or compliance gate so a poor draw changes an outcome.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Accuracy/bias applied | `skill = 0.8 * briefQuality`; noise `(draw-0.5)*0.2`; `confidence = clamp(0.3,1, round((skill - 0.06 + noise)*1000)/1000)` | source-verified | `src/farmbench/engine/consultation.ts:652-666` |
| Low roll degrades | `confidence < 0.6` ⇒ `suggestion = 'seek_second_opinion'` | source-verified | `src/farmbench/engine/consultation.ts:668-682` |
| High roll returns a concrete action | `confidence >= 0.6` ⇒ action from `CONFIDENT_CONSULT_SUGGESTIONS` indexed by `draw` | source-verified | `src/farmbench/engine/consultation.ts:670-682` |
| Deterministic and seed-bound | `uniform(seed,'consult.reliability',clock.day,'reply:<id>',0)` — stable on replay | source-verified | `src/farmbench/core/rng.ts:100` |
| Does a poor draw change an outcome? | yes: `unionRepLabourBlock` returns `BELOW_ACTION_THRESHOLD`, `pay_payroll` refuses | source-verified | `src/farmbench/engine/consultation.ts:1491-1500`; `src/farmbench/tools/registry/labor-payroll.ts:51-62` |
| Does a good draw change an outcome? | no: confident advice permits payroll which was already allowed | source-verified | `labor-payroll.ts:51` |
| Does a wage/condition term change? | **no** writer reads the union record | source-verified | repository search; `consultation.ts` consumers |
| Enabling tool for the gate | wrong (crop tools) | source-verified | `consultation.ts:1353-1387` (URN-01) |
| Recovery from poor draw | `resolve_second_opinion` advertised, but block ignores `secondOpinion.cleared` | source-verified | `consultation.ts:1243-1345`, `:1476-1500` (URN-03) |
| Gate consumer surface | `pay_payroll` + payroll `namedDeadlines` `unionHold` | source-verified | `labor-payroll.ts:51`; `observe-alerts.ts:1135-1155` |

## Complete trace

- **Exposed:** the quality parameters are published in `SPECIALISTS` and
  `status`.
- **Reachable:** any accepted booking.
- **Executed:** the draw is taken on the arrival Night and persisted as
  `confidence` + `suggestion`.
- **Effective:**
  - `suggestion === 'seek_second_opinion'` or `confidence < 0.6` →
    `BELOW_ACTION_THRESHOLD` on `pay_payroll`.
  - `stale` (≥ 90 days from arrival) → `ADVICE_EXPIRED` on `pay_payroll`.
  - Otherwise neutral.
  - No wage, working condition, compliance record or capacity variable is
    written.
- **Observable:** ready alert publishes `suggestion`/`confidence`; the payroll
  deadline publishes `unionHold` with code/reason/enabling tool.
- **Settled:** no ledger posting from the reply itself.
- **Probability note (source-derived):** with a short (12-char) brief,
  `confidence` is always below 0.6 (`skill 0.528`, `-0.06`, ±0.1), producing a
  `seek_second_opinion` and a payroll block every time. Only briefs ≥ ~80 chars
  can clear. A rational agent that must hire the rep should write a long brief.

## Verdict

**Partially functional.** The quality draw is real and consequential through
the payroll gate, but it only ever takes a positive outcome away; there is no
labour-cost/compliance gate that a good draw satisfies and no wage/condition
recommendation content. The advertised recovery path is a no-op.

## Findings

- URN-01 (High): wrong enabling tool for labour replies.
- URN-02 (Medium): no wage/condition term changes.
- URN-03 (Medium): second-opinion clearance does not release the gate.
