# Findings and fixes — contract and derivatives marketer (v4)

Re-derived against current source. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed)**. Status: `FIXED` = v3 finding closed by an applied post-v3 fix; `still-open` = confirmed present now; residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| CDM-11 | High (design) | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no marketing band. |
| CDM-12 | Medium | FIXED (residual) | Calibrated fee bands now drive live min-price/shortfall paths. |
| CDM-13 | Medium | still-open | No price-forecast scoring. |
| CDM-17 | Medium | still-open | Plan schema omits crops/targets. |
| CDM-14 | Low | FIXED | Seller shortfall notice emitted. |
| CDM-15 | Low | FIXED (residual) | Baseline lever relevance restored. |
| CDM-19/16/18 | Low | still-open | Variant reads, force-majeure delivery, cancel markers. |
| CDM-01…10 | High→Info | FIXED | Re-confirmed prior global remediation. |

---

## CDM-11 (High design) — still-open (partial): profitability

`docs/reference/scripted-year-baseline.json:18-43` seed 1 −478,835c with `profitable: false`, seeds 2/3 +945,707c/+1,469,650c with `profitable: true`; `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` as the flag threshold and fails closed on flag/recompute disagreement; `lat.md/validity-evidence.md:11` and root `README.md:3,5` document the 2/3 split. Residual: seed 1 is unprofitable and no marketing band exists.

## CDM-12 (Medium) — FIXED (residual): calibrated fee bands now live

**Current evidence:** `src/farmbench/engine/marketing-contracts.ts:516` now charges `minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu()`; `:1312` uses `htaShortfallCancellationFeeCentsPerBu()`; `src/farmbench/engine/observe-views.ts:702,712` publishes `htaLockFeeCentsPerBu()` and `htaShortfallCancellationFeeCentsPerBu()` in observation. The v3 "all helpers dead / fixed constants diverge" claim is closed for the main paths. Residual: a full audit of every band helper was not re-probed. **Fix (if any residual remains):** wire or remove any still-unused band helper and keep observation in sync.

## CDM-14 (Low) — FIXED: seller shortfall notice

**Current evidence:** `src/farmbench/engine/marketing-contracts.ts:1150-1167` pushes a `NOTICE-FORWARD-SHORTFALL-${contract.id}` with `code: 'CONTRACT_DEFAULT'` and a message describing penalty/blacklist/lien. The v3 "seller side emits no notice" asymmetry is closed.

## CDM-15 (Low) — FIXED (residual): lever relevance

**Current evidence:** `src/farmbench/engine/profit-opportunities.ts:619-623` returns `coopActive ? 25 : 5` for `contract_sale`/`hedge_futures`, replacing the v3 zero-unless-coop rule. Residual: with other production levers scored higher, appearance in the fresh four-item slice was not re-probed.

## CDM-13 (Medium) — still-open: no price-forecast scoring

`ForecastVariable` remains the weather-only union `'tMaxC'|'tMinC'|'precipMm'|'rainProbability'` (`src/farmbench/engine/info-state.ts:128-132`); `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1023`) rejects a `price` variable. **Fix:** add a `price` variable with a crop `subjectId`, resolve the actual from `marketPrice` on the target day in `forecastCalibrationReport`, and populate `realizedValue`/`error` on `state.forecasts`.

## CDM-17 (Medium) — still-open: plan schema omits crops

No `crops`/`targets` key exists in `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:11`; grep-verified). **Fix:** add `crops`/`targets` to the fallback key set for `record_marketing_plan` (or hand-write its schema) and add a schema-parity regression.

## CDM-19 (Low) — still-open: variants absent from reads

`get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324`) still returns only spot/forward price, buyers and slots; no `pricingVariant`/fee-band keys (grep-verified), though `observe-views.ts:702,712` publishes some fee lines. **Fix:** extend the tool result with the variant menu and published bands.

## CDM-16/18 (Low) — still-open

No `relieved` forward-contract status exists (grep-verified), so force-majeure grants still write a fictional full delivery. `cancel_forward_contract` still marks `defaulted` without applying reputation/standing default markers (source-verified). Fixes: add a `relieved` status accepted by `assertStateInvariants`; and either write a distinct `cancelled` status or apply the full default cascade.

## CDM-01…10 — FIXED (re-confirmed present)

HTA/basis/min-price variant seam (`marketing-contracts.ts:368-412`), state-derived force majeure (`advanced-systems.ts:1190`+), engine-set contract pricing (`registry/markets.ts`), options/futures settlement (`options.ts`, `market-system.ts#futuresSettlementEntries`), engine-bound negotiation (`negotiation.ts`), auto-seeded market rhythm (`dispatcher.ts`), buyer-default collections (`marketing-contracts.ts`), roll/cancel ledger entries, and duplicate-registration guard (`registry.ts`) all remain present in current source. These were v3 probe-verified; v4 is source-verified only.

## v3 findings closed by applied fixes

CDM-12, CDM-14, CDM-15, plus the retained CDM-01…10 FIXED set. CDM-11 remains still-open (partial: seed 1 unprofitable, no marketing band). Retained as still-open: CDM-11, CDM-13, CDM-16, CDM-17, CDM-18, CDM-19.
