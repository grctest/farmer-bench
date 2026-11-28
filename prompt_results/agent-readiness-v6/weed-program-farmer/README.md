# Weed-program farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: seedbank/carryover dynamics, spray mode rotation, mechanical control, tillage/rotation, label gates and quality economics are source-supported. Two Medium defects remain: weed-pass dedupe keys on a ledger-memo substring and unlabelled products fall back to their product id as a resistance mode. The previously dead seedbank projection is now wired to a live status tool.

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Scope

Weed-program manager: seedbank, carryover, mode rotation, mechanical control, tillage/rotation, label gates. No insect/disease thresholds, fertility, irrigation or marketing audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 0 |
| Economic (not verifiable) | 1 |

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

1. M-41-1 (**Medium**) — `weedCompletionCharges` (`agronomy.ts:420-424`) suppresses a charge when any ledger memo contains `(<order.id>)`; an unrelated posting with that substring blocks a legitimate pass charge.
2. M-41-2 (**Medium**) — `withRecordedSprayMode` (`field-work-resistance.ts:42`) falls back to `productId` as the mode for products absent from `PRODUCT_MODE`, so distinct unlabelled products cannot share a same-mode streak.
3. E-41-1 — persona economics not verifiable without a fixed-seed run.

## Now-fixed / re-verified fixed items

- **L-41-3 — FIXED (re-verified).** `projectWeedSeedbank` (`soil.ts:1158`) now has a live production caller at `tools/registry/observability.ts:427`, exposing the multi-season trajectory in a status read. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
