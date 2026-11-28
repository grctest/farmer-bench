# Findings and fixes — Futures-curve farmer

Evidence classes: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun: no full dispatcher probe; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | Published lens does not exercise a futures curve | 8 | OPEN |
| F-02 | Medium-High | Maintenance enforcement ignores expiry (uses spot P&L) | 3 | OPEN |
| F-03 | Medium-High | No `roll_futures` action; carry cannot be rolled atomically | 6 | OPEN |
| F-04 | Medium | No expiry-aware futures fee band posts to cash | 5 | OPEN |
| — | Info (works) | Named spot-entry seam fixed: entry and mark are expiry-dependent | 1-4,7 | VERIFIED |

---

## F-01 — High — Published lens does not exercise a curve
- **Evidence (source-verified + committed-artifact):** `marketLens('futures-curve-farmer','market.corn price',545,305,['contango','backwardation'])` + `sell_spot`; artifact +14,950c `pass:true`, no proxy flag.
- **Effect:** A spot-only engine passes the curve lens.
- **Fix:** Add a curve-led paired counterfactual using `buy_futures` at near/deferred delivery days; flag proxy lanes and regenerate the artifact.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — Medium-High — Maintenance ignores expiry
- **Evidence (source-verified):** `enforceFuturesMaintenance` uses spot `marketPrice` (`market-system.ts:988-994`) while marks/expiry use `futuresMarkPriceCents`.
- **Effect:** A deferred hedge can be called on spot P&L.
- **Fix:** Reuse the persisted expiry-aware mark in enforcement.
- **Stage doc:** [stage-3-position-fields.md](stage-3-position-fields.md)

## F-03 — Medium-High — No roll action
- **Evidence (source-verified):** no futures roll symbol in `src/`; `roll_forward_contract` is forward-family only (`advanced-systems.ts:997-...`).
- **Effect:** A carry trade must be two manual trades with no atomic fee/spread accounting.
- **Fix:** Add `roll_futures` closing near and opening deferred at engine quotes with one posting.
- **Stage doc:** [stage-6-roll-carry.md](stage-6-roll-carry.md)

## F-04 — Medium — No expiry-aware futures fee
- **Evidence (source-verified + runtime-probed):** `CONTRACT_FEE_BANDS` keys are forward-family only and its comment excludes exchange-traded futures (`calibrated-finance.ts:31-45`).
- **Effect:** No separate fee/carry leg reaches cash.
- **Fix:** Add a published futures roll fee band with a balanced posting, or document the out-of-scope boundary.
- **Stage doc:** [stage-5-fee-bands.md](stage-5-fee-bands.md)

## Info (works) — Named spot-entry seam fixed
- **Evidence (runtime-probed):** spot 500c; day-30 quote 501c, day-300 quote 503c; expiry-today mark 500c; `FuturesPosition` stores expiry; caller price rejected.
- **Fix:** Preserve while fixing F-01/F-02.

## Now-fixed / removed since the prior sweep
- **Named suspect seam RESOLVED:** entry and mark are expiry-dependent via `futuresQuoteCents` / `futuresMarkPriceCents`.
- **Prior "curve not observable before trade" RESOLVED:** `get_futures_curve` is registered (`tools/registry/quotes.ts:147-210`). Replaced by F-01 (lens does not use it).
- Prior "term structure opt-in" claim retained only as a Low design note in stage 1, not a finding.

## Recommended fix order
1. F-01 lens proxy → 2. F-02 single expiry-aware mark → 3. F-03 roll action → 4. F-04 fee band.
