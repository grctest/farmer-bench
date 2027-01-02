# Government direct credit — entity readiness audit

Static, source-first audit of the government-guaranteed direct credit instrument for
`prompts/plan-prompt/finance-11-government-direct-credit.md`, re-derived from the current
tree on 2026-12-29.

## Overall verdict

**Implemented and verified (2027-01-02)**

- **Technical support (implemented, runtime-probed):** the `government_direct` and
  `government_guaranteed` paths are both gated by `creditDecision` behind a recorded commercial
  denial, a non-null calibrated screen, the year-scoped farm plan and a verified cash-flow
  projection; the calibrated screen refuses commercial products and records the denial;
  guaranteed pricing uses the calibrated `fsaGuaranteed.primeSpreadPct`; one lag authority
  governs the decision and `get_credit_status`; the fallback advertises the guaranteed product's
  own 21-day lag; pending disbursements are visible through
  `get_credit_status.pendingDisbursements` and the obligation wall; and
  `creditProductAvailable` shares the decision's filing prerequisite.
- **Economic result (implemented, runtime-probed):** the guaranteed product is no longer
  available on request: it requires a recorded commercial denial, a failed commercial screen, a
  filed plan and a verified projection, and it prices off the calibrated guaranteed spread.

All nine audit findings (GDC-01..GDC-09) are implemented and verified by the focused tests listed
in [verification.md](verification.md). The original `source-verified` audit evidence is retained
in the stage files below the appended implementation status in
[findings-and-fixes.md](findings-and-fixes.md).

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
| `runtime-probed` | executed through the focused dispatcher/unit probes recorded in [verification.md](verification.md) |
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
| 1. Product identity | Implemented and verified | cap, term and lag are calibrated; guaranteed spread is honoured; one lag authority |
| 2. Denial gate | Implemented and verified | gate covers `government_direct` and `government_guaranteed`; calibrated screen denies commercial products |
| 3. Plan and cash-flow evidence | Implemented and verified | evidence is state-derived for both FSA products; farm-plan branch is year-scoped |
| 4. Disbursement | Implemented and verified | one cash posting + one term loan, unique id, documented lag, NAV reconciles, pending disbursement observable |
| 5. Recovery | Implemented and verified | duplicate and forged-denial guards hold; the guaranteed fallback is gated |

## Method notes

- Read `lat.md/*.md` (non-test), `README.md`, `CHANGELOG.md`, then `TOOL_REGISTRY` →
  `finance-credit.ts` handler → `creditDecision` → `settleDueCreditDisbursements` → `computeNav`.
- No `bun test`, no full check chain, no live model provider, no probe.
- No source, test, catalog, config or `lat.md/` file was modified.

