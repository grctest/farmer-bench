# Stage 7 - Service quality and gates

Verdict: **Partially functional** (UN-02: the gate only refuses, it does not apply advice).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Accuracy/bias draw applied | confidence from 0.80/0.06 and the seeded draw | source-verified: `src/farmbench/engine/consultation.ts:555-565` |
| Low roll degrades advice | confidence < 0.6 -> block; `seek_second_opinion` -> block | source-verified: `consultation.ts:570-575,1238-1245` |
| Advice feeds a labour gate | `pay_payroll` returns `ADVICE_EXPIRED` or `BELOW_ACTION_THRESHOLD` with the consult id | source-verified: `consultation.ts:1222-1247`; `src/farmbench/tools/registry/labor-payroll.ts:51-62` |
| Poor draw changes an outcome | yes: payroll is refused | source-verified: `labor-payroll.ts:51-62` |
| Advice changes a term | **no** (UN-02) | source-verified: `consultation.ts:1176-1247` |
| Caller cannot forge the advice | no argument sets suggestion/confidence | source-verified: `consultation.ts:1007-1110` |
