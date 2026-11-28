# Food-safety and traceability farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads. Symbols have moved since the stale audit (`siloHeatingRisk`/`guaranteePricingCents` owners etc.); current owners were used.

## Overall verdict: Partially functional

Technical support: treatment recording, withdrawal clocks, lot-stable residue tests, lineage gates and multi-outlet sale enforcement are source-supported. One High defect remains: `matchingWithdrawalActive` still applies a species-wide fallback at sale time when a raw lot lacks source-herd lineage, so one treated animal blocks unrelated clean lots of the same species.

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.

## Scope

Saleability guardian: record treatments, wait withdrawals, keep lot lineage, pass residue/inspection gates at every outlet. No ration, breeding or price strategy audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 1 (residual) |
| Economic (not verifiable) | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Treatment discipline | Fully functional by source | [stage-2-treatment-discipline.md](stage-2-treatment-discipline.md) |
| 3 | Residue testing | Fully functional by source | [stage-3-residue-testing.md](stage-3-residue-testing.md) |
| 4 | Traceability | Partially functional | [stage-4-traceability.md](stage-4-traceability.md) |
| 5 | Sale gates | Partially functional | [stage-5-sale-gates.md](stage-5-sale-gates.md) |
| 6 | Evidence | Fully functional by source | [stage-6-evidence.md](stage-6-evidence.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. H-37-1 (**High**) — `matchingWithdrawalActive` (`food-safety.ts:86-94`) falls back to species-wide matching when a raw lot has no `sourceHerdIds`; live sale callers (`livestock-sale-gate.ts:142`, `registry-livestock-sales.ts:619`) omit lineage, so an unrelated treated cow blocks a clean lot.
2. M-37-2 (**Low, residual**) — finished-good residue/withdrawal gates remain keyed on the `processed_` prefix (`food-safety.ts:49-51`, `value-added-processing.ts:422`), though a separate `gradedLotSaleGate` now covers graded lots and all minted finished goods use `processed_*`.
3. E-37-1 — persona economics not verifiable without a fixed-seed run.

## Now-fixed / re-verified fixed items

- **M-37-3 — FIXED (re-verified).** `finishedGoodSaleGate` now has live sale-outlet callers: `market-system.ts:1180`, `markets.ts:171`, `market-channels.ts:675`, `markets-specialty.ts:995`; `gradedLotSaleGate` at `market-channels.ts:638`. **source-verified.**
- **L-37-4 — FIXED (re-verified).** `run_residue_test` (`tools/registry/food-safety-residue-lab.ts:55`) is an agent-invocable, state-derived pre-sale buyer-test screen with a persisted, replay-stable result. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
