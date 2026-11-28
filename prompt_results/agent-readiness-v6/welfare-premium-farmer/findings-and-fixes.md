# Findings and fixes — welfare-premium farmer

**Re-run metadata:** Re-derived by direct reads of current source at commit `b22a8a34` (2026-11-28). The prior v6 folder was committed at `265dcc16` (2026-11-27); every claimed gap was re-opened against current symbols. Prior text is retained only as **historical** lead material. No fix was applied during the audit; regression scenarios are **proposed, not executed**. Every claim is **source-verified** or **committed-artifact**; runtime behavior is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| WP-02 | High (design) | 7 | No real welfare-premium counterfactual; the committed lens sets `market.corn premium` 555 vs 300 and reads cash, bypassing `welfareBand`/`farmMeetsWelfareStandard` (source-verified + committed-artifact). | src/farmbench/runner/lifecycle-drivers-environmental.ts:1191 `marketLens('24-welfare-premium-farmer',...)`; src/farmbench/engine/livestock-welfare.ts#welfareBand:69, #farmMeetsWelfareStandard:275 | committed-artifact + source-verified | Add a lane that builds high- vs low-welfare herds through care/housing tools, sells through `sellLivestockProduct`, and measures the premium delta in cash/NAV with `proxy:false`. | High-welfare arm earns a higher realized premium than the low-welfare arm on a profitable seed. | Both arms settle identically because the premium is advisory-only (regression guard). |
| WP-03 | Low | 6 | `PROCESSOR_WELFARE_MINIMUM = 50` is local to `livestock-health.ts:289` while the canonical floor is `WELFARE_MINIMUM_STANDARD` via `livestock-processing.ts:276`; both are 50 today but can drift (source-verified). | src/farmbench/engine/livestock-health.ts:289,313,344; src/farmbench/engine/livestock-processing.ts:276; src/farmbench/engine/livestock-welfare.ts:20 | source-verified | Import and use `WELFARE_MINIMUM_STANDARD` in the pickup outcome instead of duplicating the literal. | Pickup refusal tracks the canonical floor after a catalog change. | Pickup and delivery disagree on the floor. |
| WP-04 | Low | 5 | `processorPickupOutcome` receives the average `healthPct` of species herds, not `herdWelfare(...).score`, so pickup risk is a health proxy (source-verified). | src/farmbench/engine/livestock.ts:622-635; src/farmbench/engine/livestock-health.ts#processorPickupOutcome:292 | source-verified | Pass `herdWelfare(state, herd).score` (with a documented no-herd default) into the pickup outcome. | A high-welfare, low-health herd is no longer refused on a welfare proxy. | Pickup risk still ignores the welfare band. |
| WP-05 | Low | 3 | Stale header comment claims stocking/grazing helpers have no tick/tool callers, contradicted by live callers (source-verified). | src/farmbench/engine/housing-grazing.ts:2-7; callers src/farmbench/engine/livestock-tick.ts:958-970, src/farmbench/engine/livestock-reserves.ts:361 | source-verified | Update the comment to reflect wired tick callers, retaining only genuine hay/silage caveats. | Comment matches the live call graph. | Auditors keep reading a live seam as dead. |

## Re-statused prior findings

- WP-02 — STILL OPEN (source-verified + committed-artifact). No welfare-building lane after the 2026-11-28 commits; the committed lens still prices the field directly.
- WP-03 — STILL OPEN (source-verified). Local floor constant retained at `livestock-health.ts:289`.
- WP-04 — STILL OPEN (source-verified). `livestock.ts:627-635` still passes average `healthPct`.
- WP-05 — STILL OPEN (source-verified). Stale header comment retained in `housing-grazing.ts:2-7`.
- WP-01 — CLOSED (re-verified). Care feed is inventory-backed with balanced posting.

## Now-fixed / re-verified items

- **WP-01 (Critical) — FIXED (re-verified, source-verified).** Care feed is inventory-backed and posts a balanced ledger entry (`engine/care.ts#creditCareReserves:456`; `tools/registry/animal-care.ts:456-507`); repeated `husbandry_task task=feed` without a real kg lot is rejected rather than minting NAV.
- **All-outlet sale gate — FIXED (re-verified, source-verified).** `livestockSaleGate` is applied across `manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction and processor delivery; caller price/grade/transport labels are echoed in `ignoredArgs` and cannot improve settlement.
- **Plant/settlement pricing — FIXED (re-verified, source-verified).** Market outlets settle through `settledLotPriceCents` (`engine/market-sale-paths.ts:205`), so the welfare multiplier must be state-derived to affect cash.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 3 |
