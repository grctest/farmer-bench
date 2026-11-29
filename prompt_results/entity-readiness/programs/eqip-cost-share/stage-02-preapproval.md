# Stage 2 — Preapproval (`eqip`)

**Bottom line: PARTIAL (EQ-03, EQ-04).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `apply_grant` accepts `approved` and `practiceStarted` keys (`programs.ts:501-502`). |
| Reachable | PARTIAL | No separate preapproval tool or persisted marker exists (EQ-04); the flags are supplied on the claiming call. |
| Executed | PARTIAL | `evaluateExtendedProgram` returns `PRACTICE_BEFORE_APPROVAL` when `practiceStarted && !approved` (`engine/programs.ts:413-419`); a caller can simply set `approved: true`. |
| Effective | FAIL | No state-backed authorization record; the gate is self-certified (EQ-03/EQ-04). |
| Observable | PARTIAL | Rejection code specific and non-destructive, but no `enablingTool` names a preapproval tool because none exists. |
| Settled | N/A | — |
| Repeatable | NOT PROBED | — |

**Fix and regressions** for EQ-03/EQ-04 in `findings-and-fixes.md`. Runtime **not re-probed**.
