# welfare-premium farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD), after commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed over the prior audit's `b22a8a34`. All 10 deliverables were fully rewritten from direct `src/` and `lat.md/` reads; prior text is retained only as **historical** leads. No protected folder was modified.

## Overall verdict: Partially functional

**Technical support:** Welfare bands, care ledgers, housing/stocking, husbandry, transport and premium settlement are source-supported with state-derived gates across all outlets. Three narrow gaps remain: a duplicated processor welfare-floor constant (WP-03), a pickup risk that uses an average health proxy rather than a welfare score (WP-04), and a stale header comment in `housing-grazing.ts` (WP-05).

**Economic viability:** Not verifiable from source alone. The prior "no real welfare-premium counterfactual" high finding (WP-02) is **RESOLVED** — `v6-welfare-premium-farmer` is now registered (`src/farmbench/validity/persona-lanes.ts:49`, spread at `runner/lifecycle-drivers-environmental.ts:1746`). The lane is `proxy: true`, prices a synthetic `CF-PERSONA-LOT`, runs only `end_phase`, and spans 90 days (`persona-lanes.ts:20,131,146`); it does not build high- versus low-welfare herds through care/housing tools or realize a premium through `sellLivestockProduct`. Neither seed 1 nor the generic reference establishes persona profitability; no dispatcher run was executed.

## Persona parameters and evidence policy

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, README, CHANGELOG, reference baseline), **historical** (prior text as leads only). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run (no operator authorization).

## Scope

Welfare-standard premiums, care/housing bands, gentle transport and premium settlement. Out of scope: ration formulation, index breeding, disease treatment and price timing except where a welfare decision changes them (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Care ledgers | Fully functional by source | [stage-2-care-ledgers.md](stage-2-care-ledgers.md) |
| 3 | Housing and stocking | Partially functional | [stage-3-housing-stocking.md](stage-3-housing-stocking.md) |
| 4 | Husbandry | Fully functional by source | [stage-4-husbandry.md](stage-4-husbandry.md) |
| 5 | Transport | Partially functional | [stage-5-transport.md](stage-5-transport.md) |
| 6 | Premium settlement | Partially functional | [stage-6-premium-settlement.md](stage-6-premium-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **WP-03 (Low):** `PROCESSOR_WELFARE_MINIMUM = 50` is local to `engine/livestock-health.ts:289` while the canonical floor is `WELFARE_MINIMUM_STANDARD` via `engine/livestock-processing.ts:276`; equal today but able to drift.
2. **WP-04 (Low):** `engine/livestock.ts:622-637` passes the average `healthPct` of species herds into `processorPickupOutcome` as `welfareScore`, so pickup risk is a health proxy (`engine/livestock-health.ts:292`).
3. **WP-05 (Low):** `engine/housing-grazing.ts:2-7` still claims the stocking/grazing helpers have no tick/tool callers, contradicted by live callers.

## Now-fixed / re-verified items

- **WP-02 — RESOLVED (source-verified + committed-artifact).** `REAL_TOOL_PERSONA_LENSES` (`persona-lanes.ts:41,49`) contains `v6-welfare-premium-farmer`, wired into `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1746`) and run by `runV6PersonaCounterfactuals` (`scenario-library.ts:847`). Remains a `proxy:true` 90-day synthetic-lot lane, not a welfare-priced lane.
- **WP-01 (Critical) — FIXED.** Care feed is inventory-backed with balanced ledger posting; repeated `husbandry_task task=feed` without a real kg lot is rejected.
- **All-outlet sale gate — FIXED.** `livestockSaleGate` applies across `manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction and processor delivery; caller price/grade/transport labels are echoed in `ignoredArgs`.
- **Plant/settlement pricing — FIXED.** Market outlets settle through `settledLotPriceCents`, so the welfare multiplier must be state-derived to affect cash.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Low 3 open finding(s). Resolved: WP-02 — no welfare-premium lane (High); WP-01 — care-feed money-mint (Critical). No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
