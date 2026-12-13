# Gate 5 — Persistent

Residual grade, hold, residue debit, wear/replacement history and liability markers survive documented boundaries. Evidence class: **source-verified**; the 730-day replay is **not re-probed**.

| Residual | Stored on | Cleared by | Survives year 365 |
|---|---|---|---|
| Treatment history and withdrawal | herd `treatments[]`, individuals | nothing (elapsed ticks only unblock) | yes |
| Per-head `withdrawalUntilDay` | individual | time | yes (absolute day stamp) |
| Machine residue record | sprayer hygiene | cleanout / legal rinsate | yes until cleaned |
| Field/machine contamination | sprayer hygiene maps | clean recomputes; never silently zeroed | yes |
| Rinsate records | hygiene state (bounded 24) | never deleted | yes |
| Machine condition/hours/wear | machine | paid repair/service | yes |
| Repair job history, parts lines | shop | completion only marks complete | yes |
| Perennial yield history, injury, disease pressure | block | paid care | yes |
| Field history (unharvested markers, rotation) | field history | new seasons push into a 4-season window | yes, bounded |
| Graded/finished-good shelf life | lot/batch | expiry + disposal | yes |
| Residue test result | lot | lot removal only | yes |
| Insurance claim markers | funds | year-scoped keys; prior postings stay | yes |
| Custom-work settled marker | funds | never | yes |

No source branch clears these on `yearIndex` change; the only year-scoped resets are capacity/claim keys (new allowance), not a clearing of history.

## Year-boundary case R-YEAR

Baseline: a herd mid-withdrawal, a machine with residual wear and an open job, a failed residue lot, a perennial block with injury, a custom-work settled marker. Trigger: `end_day` into the next year. Immediate effect: clock increments. Delayed effect: withdrawal counts down; nothing resets. Spread: same gates. Persistence: all stamps remain; `settledLotPriceCents`, `computeNav`, `environmentalQualityBreakdown` and `assertStateInvariants` read the same fields. Recovery: unchanged tools. Settlement: same ledger. Verdict: pass.

## Verdict

Gate 5 passes.
