# Agent readiness v6 re-run — the conception-to-weaning farmer (prompt 90)

Audit control (re-run 2026-11-29): seed **1** (recorded, **not executed**); ruleset **`standard`**; opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization); runtime is **not runtime-probed**. Claims are **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Breeding, timed AI, gestation, assisted calving, neonatal care and sale gates are live in current source. Gaps: `mortalityCheck` is a compatibility stub rather than the live death engine (C-01), timed-AI parturition rows are forecast-only while `daysBred` is the real birth clock (C-02), caller `gestationDays` is published but clamped to the species window (C-03), and scratch files remain in `src/engine` (C-04, further partially closed). No public `wean` action exists, as the prompt anticipates.
- **Economic viability: Not verifiable.** No persona-pure fixed-seed A/B; the published scripted driver is unprofitable on seeds 1–3 (`README.md:3`).

## Scope

Prompt 90 stages 1–7: conception, gestation, calving, neonatal care, weaning/sale gates and profit. Index-based mate selection, embryo transfer, ration optimisation and price strategy are out of scope except where a reproductive decision changes them.

## Severity counts — Critical 0, High 1, Medium 2, Low 1

## Stage documents

| Stage | Verdict | Document | Top issue |
|---|---|---|---|
| 1 Orientation | Functional (source-only) | [stage-1-orientation.md](stage-1-orientation.md) | Herd/neonatal state observable before service. |
| 2 Conception | Partially functional | [stage-2-conception.md](stage-2-conception.md) | C-03: `gestationDays` advertised but clamped. |
| 3 Gestation | Partially functional | [stage-3-gestation.md](stage-3-gestation.md) | C-02: `daysBred` is the live clock, parturition is forecast. |
| 4 Calving | Partially functional | [stage-4-calving.md](stage-4-calving.md) | Assist window live; risk inputs state-derived. |
| 5 Neonatal | Partially functional | [stage-5-neonatal.md](stage-5-neonatal.md) | C-01: live mortality via reserves/colostrum, not `mortalityCheck`. |
| 6 Weaning and sale gates | Partially functional | [stage-6-weaning.md](stage-6-weaning.md) | No `wean` action (by design); one authoritative sale gate. |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) | No persona-pure fixed-seed A/B. |

## Top open issues

1. **C-01 (High):** `mortalityCheck` has no live caller; citing it as the death engine audits a no-op.
2. **C-02 (Medium):** timed-AI parturition rows are forecast-only, not the birth trigger.
3. **C-03 (Medium):** caller `gestationDays` is advertised but species-clamped at breeding.
4. **C-04 (Low):** scratch files remain in `engine/` (3 now, down from 5).

## Now-fixed / resolved items

No finding is fully resolved. C-02 and C-04 are **further partially closed**: `forecastOnly` is now published in observation (`engine/observe-views.ts:1872`, `tools/registry/foundation.ts:571`), and two of the five previously listed scratch files are gone (`livestock-value.ts.liv-rio-tmp`, `soil.ts.liv-rio-tmp`); three remain (`agronomy.ts.new`, `enabling-tool-integrity.ts.wtmp`, `machinery-system.ts.probe`). `v6-weaned-calf-premium-farmer` is a `proxyLens` (**committed-artifact**).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Medium 2, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
