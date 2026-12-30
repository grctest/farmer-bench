# Government direct credit — entity readiness audit

Static, source-first audit of the government-guaranteed direct credit instrument for
`prompts/plan-prompt/finance-11-government-direct-credit.md`, re-derived from the current
tree on 2026-12-29.

## Overall verdict

**Partially functional**

- **Technical support (partial, `source-verified`):** the `government_direct` path is gated by
  `creditDecision`, schedules a `credit_disbursement`, settles one term loan in the Night
  lending pass, and is guarded against duplicate disbursement. However the guaranteed product
  that the denial names as fallback (`government_guaranteed`) is not gated at all, the calibrated
  commercial-denial screen never denies a commercial request, and two lag authorities disagree.
- **Economic result (partial, `source-verified`):** the guaranteed product is a loan available on
  request with no denial, farm-plan or cash-flow evidence; it is priced off the unsecured rating
  spread instead of the calibrated guaranteed spread; the 14-day fallback advertises a lag it
  never pays. No runtime probe was executed, so no success claim is made.

## Audit configuration (fixed for all evidence in this report)

| Parameter | Value |
|---|---|
| Seed | `gov-direct-audit-20261229` |
| Ruleset | `realism_v1` |
| Opening scenario | `buildStartingState(loadCatalogBundle())`, `yearIndex = 0`, `day = 1`, default persisted rating `B` |
| Horizon | 365 crop days, `yearIndex 0`, phases `M/A/E/N` |
| Operator | one `request_credit` application, one Night disbursement after the published lag, one `repay_term_loan` |

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | read directly from current `src/` on 2026-12-29; a defect or impossibility may be established, success cannot |
| `committed-artifact` | an existing test/report in the tree, treated as dated expectation only |
| `runtime-probed` | none — no fixed-seed dispatcher run was executed (operator authorization not given) |
| `historical` | prior audit IDs supplied with the prompt, cross-checked against today's `src/` |

## Report contents

- [verification.md](verification.md) — anchors, evidence matrix, what was and was not checked
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, positive/negative regressions
- [stage-1-product-identity.md](stage-1-product-identity.md)
- [stage-2-denial-gate.md](stage-2-denial-gate.md)
- [stage-3-plan-and-cash-flow-evidence.md](stage-3-plan-and-cash-flow-evidence.md)
- [stage-4-disbursement.md](stage-4-disbursement.md)
- [stage-5-recovery.md](stage-5-recovery.md)

## Stage summary

| Stage | Outcome | Headline |
|---|---|---|
| 1. Product identity | Partially functional | cap is calibrated; term is hard-coded; rating-A lag contradicts the published lag; guaranteed spread is unused |
| 2. Denial gate | Not functional | gate covers `government_direct` only; `government_guaranteed` is available on request; calibrated denial screen is inert |
| 3. Plan and cash-flow evidence | Partially functional | evidence is state-derived for `government_direct`; not required for `government_guaranteed`; farm-plan branch is not year-scoped |
| 4. Disbursement | Functional (`source-verified`, not runtime-probed) | one cash posting + one term loan, unique id, documented lag, NAV reconciles |
| 5. Recovery | Partially functional | duplicate and forged-denial guards hold; the ungated guaranteed product still frees cash |

## Method notes

- Read `lat.md/*.md` (non-test), `README.md`, `CHANGELOG.md`, then `TOOL_REGISTRY` →
  `finance-credit.ts` handler → `creditDecision` → `settleDueCreditDisbursements` → `computeNav`.
- No `bun test`, no full check chain, no live model provider, no probe.
- No source, test, catalog, config or `lat.md/` file was modified.

