# Union representative (`union_rep`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-15-union-representative.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically -> Partially functional technically; economic result not established.**

`SPECIALISTS.union_rep = { label: 'Union representative', costCents: 5_000, lagDays: 1, accuracy: 0.8, bias: 0.06, conflict: false }` (`src/farmbench/engine/consultation.ts:76-83`) - the cheapest, fastest specialist, matching the prompt.

Enhancement pass: all 8 stage rows plus the Method tool-count claim re-checked against current source; no runtime probe. 6 confirmed, 3 corrected, 0 invalidated, 1 new. See [verification.md](verification.md).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` and the dedicated `consult_union_rep` tool (`tools/registry/consultation.ts:309-364`) |
| 2 | Fee/lag | Fully functional | 5,000c, 1-day reply (`consultation.ts:76-83`) |
| 3 | Accuracy/bias/conflict | Fully functional | 0.80 / 0.06 / no conflict |
| 4 | Topic scope | Fully functional (corrected) | `labour` topic only (`consultation.ts:166`); wage/working-condition advice is its content, not separate topics |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules (`consultation.ts:95-107`) |
| 6 | Advice delivery | Fully functional (corrected) | reply resolves through `advanceConsultationNight` and gates `pay_payroll` via `unionRepLabourBlock` (`labor-payroll.ts:51-62`); the content stays advisory |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` (`consultation.ts:1007`) |
| 8 | Profit/invariants | Not established | 5,000c vs improved labour outcomes needs a run |

## Findings

No material finding. As with every specialist, the advice is a confidence-scored suggestion, and a stale (>90 days) or duplicate brief is handled by the published windows rather than silently re-charged.
Method: [verification.md](verification.md).

## New findings (enhancement pass)

### NEW-01 (Medium) - The union-rep gate covers only `pay_payroll`; raises and hire wages bypass it

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/tools/registry/labor-payroll.ts:51-62`; `src/farmbench/tools/registry/labor.ts:1909-2038` (`pay_bonus`), `:312-713` (`hire_worker`).
- Why: `pay_payroll` calls `unionRepLabourBlock` and returns `ADVICE_EXPIRED`/`BELOW_ACTION_THRESHOLD` before settling. `pay_bonus` grants a raise (`hourlyWageCents` changes, `labor.ts:1970-1981`) and `hire_worker` sets a wage within the catalog band, neither consulting the gate. `lat.md/information-programs.md:67` says a stale or verification-advising reply "blocks wage setting until rebooked", but a wage can be raised with no union-rep advice at all, so the advertised gate is partial.
- Fix: call `unionRepLabourBlock` from every path that changes `hourlyWageCents` (`pay_bonus`, `hire_worker`) or narrow the documented claim to payroll payment only.
- Positive regression: with a stale union-rep reply, `pay_bonus raisePct=10` is rejected with `ADVICE_EXPIRED` and the wage is unchanged. Negative regression: with fresh confident advice the raise applies and `pay_payroll` still works.
