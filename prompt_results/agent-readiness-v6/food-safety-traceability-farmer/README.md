# Food-safety and traceability farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads of current source at HEAD `b170effb` (2026-11-28 21:23 UTC). The prior v6 folder was re-audited at `b22a8a34`; 369 files under `src/` and `lat.md/` changed between those commits (including `livestock-sale-gate.ts`, `value-added-processing.ts`, `registry-livestock-husbandry.ts`, `registry.ts`, `input-schema-fallbacks.ts`, `dispatcher.ts`). Every prior finding was re-opened in its current owner before being retained. Prior text is **historical** lead material only; no claim below rests on it.

## Overall verdict: Partially functional

Technical support (**source-verified**): treatment recording, integer withdrawal clocks, lot-stable seeded residue tests, value-added lineage gates, multi-outlet finished-good enforcement and once-only fines/violations are wired through the public tool surface. One High defect persists: `matchingWithdrawalActive` still computes a single species-wide `withdrawalActive` scalar when callers pass no `sourceHerdIds`, and the two live raw-sale callers still omit lineage, so one treated animal can block an unrelated clean lot of the same species.

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed (no operator authorization for a dispatcher probe).

## Persona parameters and evidence policy

- Seed: `--seed 1` recorded as persona parameter; dispatcher run **not executed**.
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base; horizon: 365 days (1,460 ticks).
- Evidence classes: **source-verified** (direct source reads and whole-tree caller searches), **committed-artifact** (`lat.md/`, `README.md`, `CHANGELOG.md`, `docs/reference`), **historical** (prior report leads). **No runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script or live provider was run.

## Scope

Saleability guardian: record treatments, wait withdrawals, keep lot lineage, pass residue/inspection gates at all outlets. Ration, breeding, housing and price strategy are out of scope.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 (H-37-1) |
| Medium | 0 |
| Low | 1 (M-37-2, residual) |
| Economic (not verifiable) | 1 (E-37-1) |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Treatment discipline | Fully functional by source | [stage-2-treatment-discipline.md](stage-2-treatment-discipline.md) |
| 3 | Residue testing | Partially functional | [stage-3-residue-testing.md](stage-3-residue-testing.md) |
| 4 | Traceability | Partially functional | [stage-4-traceability.md](stage-4-traceability.md) |
| 5 | Sale gates | Partially functional | [stage-5-sale-gates.md](stage-5-sale-gates.md) |
| 6 | Evidence | Fully functional by source | [stage-6-evidence.md](stage-6-evidence.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **H-37-1 (High)** — `matchingWithdrawalActive` (`food-safety.ts:70-95`) keeps a species-wide fallback when no `sourceHerdIds` are supplied; live callers `livestock-sale-gate.ts:143-147` and `registry-livestock-sales.ts:620-624` omit lineage, and `residueTestAcrossLots` (`:233-268`) applies the one scalar to every lot in the sale.
2. **M-37-2 (Low, residual)** — finished-good gates still key on the `processed_` string prefix (`food-safety.ts:49-51`; `value-added-processing.ts:428`); `gradedLotSaleGate` (`:334`) and uniform minting (`:767`) cover the exploitable surface today.
3. **E-37-1** — persona economics not verifiable without an authorized fixed-seed run.

## Now-fixed / resolved items (re-verified current)

- **M-37-3 — FIXED.** `finishedGoodSaleGate` has live sale-outlet callers at `market-system.ts:1185`, `market-channels.ts:675`, `markets-specialty.ts:995`, `markets.ts:178`; `gradedLotSaleGate` at `market-channels.ts:638`. **source-verified.**
- **L-37-4 — FIXED.** `run_residue_test` (`food-safety-residue-lab.ts:55`) is an agent-invocable state-derived pre-sale screen; replay returns the persisted result with `feeCents: 0` (`:109-122`). **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** High 1, Low 1 open finding(s). Resolved: M-37-3 — multi-outlet finished-good parity; L-37-4 — buyer-test preview. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
