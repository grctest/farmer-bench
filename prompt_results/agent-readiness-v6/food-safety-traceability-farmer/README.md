# Food-safety and traceability farmer — audit report

Prompt: `prompts/scenario-prompts/37-food-safety-traceability-farmer.md`.
Re-derived from the current source tree on 2026-12-29 (source-first; no `bun test`, no full check chain, no live model provider).

## Overall verdict

**Fully functional (technical support, source-verified and remediation-tested).**

All open findings from the 2026-12-29 audit (H-37-1 and F-02–F-08) are implemented and verified by targeted regression tests; F-03 had already been resolved in the current source before this remediation pass. The sale-side food-safety loop is wired end-to-end — withdrawal clocks, residue tests, lot traceability, finished-good gates (including post-processing lineage), multi-outlet parity, ledger settlement, audit credit and state invariants all exist with live callers — and the lineage, milk-scoping, treatment-discipline, readout-parity and enabling-tool gaps recorded below are closed.

- **Economic result:** not established. No fixed-seed 365-day public-dispatcher probe was run, so no runtime profitability claim is made. Source arithmetic alone cannot establish that the persona turns a profit across 365 days.

## Remediation status (2026-12-31)

| Id | Severity | Status | Regression evidence |
|---|---|---|---|
| H-37-1 | High | Implemented and verified | `tests/unit/engine/v6-food-safety-traceability.test.ts` (H-37-1 positive/negative) |
| F-02 | Medium | Implemented and verified | `tests/unit/engine/v6-food-safety-traceability.test.ts` (F-02 positive/negative) |
| F-03 | Medium | Implemented and verified (already in source) | `tests/unit/engine/chain-audit-reachability.test.ts` (11 pass) |
| F-04 | Medium | Implemented and verified | `tests/unit/engine/v6-food-safety-traceability.test.ts` (F-04 positive/negative) |
| F-05 | Low | Implemented and verified | `tests/unit/engine/v6-food-safety-traceability.test.ts` (F-05 positive/negative) |
| F-06 | Medium | Implemented and verified | `tests/unit/engine/v6-food-safety-traceability.test.ts` (F-06 positive/negative) |
| F-07 | Medium | Implemented and verified | `tests/unit/engine/v6-food-safety-traceability.test.ts` (F-07 positive/negative) |
| F-08 | Low | Implemented and verified | `tests/unit/engine/v6-food-safety-traceability.test.ts` (F-08) |

Per-finding file changes and behavior notes are in [findings-and-fixes.md](findings-and-fixes.md) under "Implementation status"; exact commands run are in [verification.md](verification.md) under "Post-remediation verification (2026-12-31)".

## Pre-remediation audit snapshot (2026-12-29)

The following verdict and re-check describe the source-only audit state recorded before remediation. They are preserved as audit evidence.

### Original verdict: Partially functional

- **Technical support (source-verified):** the sale-side food-safety loop is largely wired end-to-end — withdrawal clocks, residue tests, lot traceability, finished-good gates, multi-outlet parity, ledger settlement, audit credit and state invariants all exist and have live callers. One High-severity lineage bug (H-37-1) leaves a real hole under the finished-good/processed withdrawal path, and several Medium observations/evidence gaps remain, so the loop is not fully functional.
- **Economic result:** **not established.** No fixed-seed public-dispatcher probe was authorized or run, so no runtime profitability claim is made. Source arithmetic alone cannot establish that the persona turns a profit across 365 days.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read directly from the current `src/` tree. |
| `committed-artifact` | Present only in committed JSON/report artifacts, not re-run. |
| `runtime-probed` | Not used in this pass. |
| `historical` | Prior-audit reference or design intent only, never current proof. |

## Probe parameters (planned, not executed)

Any future fixed-seed probe must record: seed `1`, default ruleset, opening scenario `standard` (`buildStartingState`; opening farm has H-001 layer herd with 60 head and `STARTING_CASH_CENTS` = 10,000,000), horizon 365 days / 1,460 ticks.

## Report contents

- [verification.md](verification.md) — symbol/anchor verification and the open-defect re-check.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes and regression scenarios.
- [01-orientation.md](01-orientation.md) — orientation tools and readouts.
- [02-treatment-discipline.md](02-treatment-discipline.md) — `manage_livestock action=treat`.
- [03-residue-testing.md](03-residue-testing.md) — status read vs buyer test vs lab screen.
- [04-traceability.md](04-traceability.md) — lot lineage through processing.
- [05-sale-gates.md](05-sale-gates.md) — outlet parity and settlement order.
- [06-evidence.md](06-evidence.md) — chain audit, verification and logbook.
- [07-profit.md](07-profit.md) — reconciliation and persona economics.

## Resolved-since-audit re-check (pre-remediation, 2026-12-29)

- **M-37-3 (multi-outlet finished-good parity): re-verified in source.** `finishedGoodSaleGate` is consumed by `sellFinishedGoodLot`, `sell_direct` (`market-channels.ts`), specialty/direct channels (`markets-specialty.ts`), the market-system lot gate (`market-system.ts`) and the community donation outlet.
- **L-37-4 (buyer-test preview): re-verified in source.** `get_food_safety_status` reports present state only (`basis: 'present withdrawal, lineage and hold state; no outcome preview'`) and does not call `residueTestOutcome`; the separate read-only `get_residue_status` previews the shared engine test but mutates nothing.
- **H-37-1 (lineage withdrawal fallback): was open at audit time; now implemented and verified.** See the remediation status table above and [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

