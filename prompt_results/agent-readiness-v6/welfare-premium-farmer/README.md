# welfare-premium farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Welfare scoring, care ledgers, housing/stocking, husbandry, transport and processor gates are exposed with live callers. Gaps are duplicated welfare floor constants, a health proxy in processor pickup and a welfare counterfactual that bypasses the real gate.

Economic viability: Not verifiable from source alone. The committed welfare-premium lens sets `market.corn premium` 555 vs 300 rather than building welfare herds, so it does not exercise the premium gate. Neither seed 1 nor the generic reference establishes persona profitability.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Welfare bands, humane stocking, gentle transport and documented husbandry earning a sale premium. Out of scope: ration formulation, breeding for index, disease treatment and price timing (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 3 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Care ledgers | Fully functional by source | [stage-2-care-ledgers.md](stage-2-care-ledgers.md) |
| 3 | Housing and stocking | Fully functional by source | [stage-3-housing-stocking.md](stage-3-housing-stocking.md) |
| 4 | Husbandry | Fully functional by source | [stage-4-husbandry.md](stage-4-husbandry.md) |
| 5 | Transport | Partially functional | [stage-5-transport.md](stage-5-transport.md) |
| 6 | Premium settlement | Partially functional | [stage-6-premium-settlement.md](stage-6-premium-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **WP-02 (High, design):** no real welfare-premium counterfactual; the committed `24-welfare-premium-farmer` lens sets `market.corn premium` 555 vs 300 and reads cash, bypassing `welfareBand`/`farmMeetsWelfareStandard` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1191`).
2. **WP-03 (Low):** `PROCESSOR_WELFARE_MINIMUM = 50` is local to `src/farmbench/engine/livestock-health.ts:289` while the canonical floor is `WELFARE_MINIMUM_STANDARD` via `livestock-processing.ts:276`; both are 50 today but can drift.
3. **WP-04 (Low):** `processorPickupOutcome` receives average `healthPct`, not `herdWelfare(...).score` (`src/farmbench/engine/livestock.ts:627-635`), so pickup risk is a health proxy.
4. **WP-05 (Low):** stale header comment in `src/farmbench/engine/housing-grazing.ts:2-7` claims live tick/tool helpers are dead.

## Now-fixed / re-verified items

- **WP-01 (Critical) — FIXED (re-verified, source-verified).** Care feed is inventory-backed and posts a balanced ledger entry (`engine/care.ts#creditCareReserves:456`; `tools/registry/animal-care.ts:456-507`); repeated `husbandry_task task=feed` without a real kg lot is rejected rather than minting NAV.
- **All-outlet sale gate — FIXED (re-verified, source-verified).** `livestockSaleGate` is applied across `manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction and processor delivery; caller price/grade/transport labels are echoed in `ignoredArgs` and cannot improve settlement.
- **Plant/settlement pricing — FIXED (re-verified, source-verified).** Market outlets settle through `settledLotPriceCents` (`engine/market-sale-paths.ts:205`), so the welfare multiplier must be state-derived to affect cash.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
