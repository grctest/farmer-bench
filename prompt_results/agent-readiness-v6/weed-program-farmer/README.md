# Weed-program farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads at HEAD `b170effb` (prior snapshot `b22a8a34`). `agronomy.ts` (+32), `field-work-resistance.ts` (+5) and `soil.ts` were re-opened in current owners. Prior text is **historical** only.

## Overall verdict: Partially functional

Technical support (**source-verified**): seedbank/carryover Night updates, spray-mode recording, mechanical work orders, tillage/rotation effects, label gates and harvest economics are wired through the public surface. Two Medium findings persist: `weedCompletionCharges` suppresses a charge when any ledger memo contains `(<order.id>)` (M-41-1), and `withRecordedSprayMode` falls back to `effect.productId` as the mode when `productMode` is absent (M-41-2), splitting same-mode streaks across unlabelled products.

Economic viability: **Not verifiable from source alone**; no fixed-seed persona run (no probe authorization).

## Persona parameters and evidence policy
- Seed `--seed 1` recorded, **not executed**; ruleset `standard`; default opening; 365-day horizon (1,460 ticks).
- Evidence: **source-verified**, **committed-artifact**, **historical**; **no runtime-probed** claim.

## Scope
Weed-program manager: seedbank, carryover, same-mode resistance, mechanical control, tillage/rotation within label rules. Insect/disease thresholds, fertility, irrigation and marketing out of scope.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (M-41-1, M-41-2) |
| Low | 0 |
| Economic (not verifiable) | 1 (E-41-1) |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Seedbank and carryover | Fully functional by source | [stage-2-seedbank-and-carryover.md](stage-2-seedbank-and-carryover.md) |
| 3 | Mode rotation | Partially functional | [stage-3-mode-rotation.md](stage-3-mode-rotation.md) |
| 4 | Mechanical control | Partially functional | [stage-4-mechanical-control.md](stage-4-mechanical-control.md) |
| 5 | Tillage and rotation | Fully functional by source | [stage-5-tillage-and-rotation.md](stage-5-tillage-and-rotation.md) |
| 6 | Label gates | Fully functional by source | [stage-6-label-gates.md](stage-6-label-gates.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues
1. **M-41-1 (Medium)** — `weedCompletionCharges` memo-substring dedupe at `agronomy.ts:420-424`.
2. **M-41-2 (Medium)** — `withRecordedSprayMode` `effect.productId` fallback at `field-work-resistance.ts:42`.
3. **E-41-1** — persona economics not verifiable.

## Now-fixed / resolved item
- **L-41-3 — FIXED.** `projectWeedSeedbank` has a live caller at `tools/registry/observability.ts:427`. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2 open finding(s). Resolved: L-41-3 — seedbank projection unwired. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
