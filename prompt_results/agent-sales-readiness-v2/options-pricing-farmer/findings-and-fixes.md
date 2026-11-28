# Findings and fixes — Options-pricing farmer

Evidence classes: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun: no full dispatcher probe; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | Stored premium omits standing factor applied to cash | 2,3,4 | OPEN |
| F-02 | High | Published lens never opens or settles an option | 8 | OPEN |
| F-03 | Medium | Time value uses a synthetic 365-day window | 3 | OPEN |
| F-04 | Low | Schema allowlist keeps ignored option caller price expressible | 6,7 | OPEN |
| — | Info (works) | Flat-premium seam fixed; premium, marks, margin calls, settlement live | 2-7 | VERIFIED |

---

## F-01 — High — Stored premium omits standing factor applied to cash
- **Evidence (source-verified):** `openOptionPosition` calls `optionPremiumCentsPerUnit` with no standing (`options.ts:212-218`) while `open_option` cash uses `getReputationScore` (`advanced-systems.ts:753-761`).
- **Effect:** Risk book and ledger disagree; marks/time value use the wrong basis.
- **Fix:** Persist the actually paid premium or pass the same standing score into `openOptionPosition`.
- **Stage docs:** [stage-2-premium.md](stage-2-premium.md), [stage-3-time-value.md](stage-3-time-value.md), [stage-4-marking.md](stage-4-marking.md)

## F-02 — High — Published lens never exercises an option
- **Evidence (source-verified + committed-artifact):** `marketLens('options-pricing-farmer','market.corn price',535,305)` + `sell_spot`; artifact +15,950c `pass:true`, no proxy flag.
- **Effect:** A flat-premium or dead option book passes the gate.
- **Fix:** Add an option-led paired counterfactual and flag proxy lanes.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-03 — Medium — Time value uses a synthetic 365-day window
- **Evidence (source-verified):** `quoteOptionPremiumCents` builds a unit position opened day 1/expiry 365 and passes `365 − daysRemaining` (`options.ts:93-105`), while nightly marks use the real contract dates.
- **Effect:** Premium decay can diverge from the mark curve.
- **Fix:** Compute sqrt-time from real opened/expiry dates.
- **Stage doc:** [stage-3-time-value.md](stage-3-time-value.md)

## F-04 — Low — Schema allowlist keeps ignored caller price expressible
- **Evidence (source-verified):** `PRICE_ARGS_USED_BY_TOOL` (`input-schema-fallbacks.ts:270-281`) lists `underlyingPriceCents` for open/settle while handlers override it (`advanced-systems.ts:888-897`).
- **Effect:** Agent can waste a call on a discarded price.
- **Fix:** Remove allowlist entries and regenerate JSON with a parity gate.
- **Stage docs:** [stage-6-tool-route.md](stage-6-tool-route.md), [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Info (works) — Flat-premium seam fixed
- **Evidence (runtime-probed):** flat 25c vs intrinsic+time 202c; time value 2c; margin call 650c; night marking and cash margin call wired.
- **Fix:** Preserve while fixing F-01/F-02/F-03.

## Now-fixed / removed since the prior sweep
- **Named flat-premium seam RESOLVED:** premium is intrinsic + sqrt-of-time with a catalog floor and no caller mark.
- **Prior "no option positions in Observation" RESOLVED:** options slice exists (`observe-views.ts:733-760`); old absence finding removed.
- Tool routes `open_option`/`settle_option` re-verified state-mutating and cash-posting; no dead-route claim retained.

## Recommended fix order
1. F-01 stored premium basis → 2. F-02 lens proxy → 3. F-03 real time window → 4. F-04 schema parity.
