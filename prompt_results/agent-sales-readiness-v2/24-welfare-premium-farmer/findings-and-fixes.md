# Findings and fixes — welfare-premium farmer

Severity-ranked, source-verified findings for the welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**MOSTLY WORKS — premium, penalty, minimum standard and processor gate are live and reach cash; the residual issues are a redundant published multiplier and proxy-based persona evidence.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Medium** | Welfare lens counterfactual is a synthetic corn premium | 8 |
| F-02 | **Low** | Redundant welfare multiplier published but not applied in processor payout | 6 |
| F-03 | **Low** | 65/50 cutoffs not published as named observation fields | 1 |
| F-04 | **Info (works)** | Premium, penalty, floor and processor gate verified | 3, 4, 5, 6, 7 |

---

## F-01 — Medium — Welfare lens counterfactual is a synthetic corn premium

- **Evidence:** `lifecycle-drivers-environmental.ts:1191` `marketLens('24-welfare-premium-farmer','market.corn premium',555,300)`; committed seed-3 artifact `deltaCents=14449`.
- **Stage:** 8
- **Fix:** Replace with a herd-welfare counterfactual that calls `get_welfare_report` and a priced sale; publish seed-1 delta.

## F-02 — Low — Redundant welfare multiplier published but not applied in processor payout

- **Evidence:** `markets.ts:1294` computes `deliveryAcceptance.priceMultiplier`; `:1319,1341` apply welfare through `processorTransportSettlement` and standing; `:1433` echoes both. Weight penalty is zero on accepted loads, so no cash is lost today.
- **Stage:** 6
- **Fix:** Delete or apply `deliveryAcceptance.priceMultiplier` to prevent future divergence.

## F-03 — Low — 65/50 cutoffs not published as named observation fields

- **Evidence:** `observe.ts:917-923` exposes `eligible`, `band` and `premiumMultiplier` but not `premiumFloor`/`minimumStandard` (`livestock-welfare.ts:20,23`).
- **Stage:** 1
- **Fix:** Add the two constants to the welfare slice.

## F-04 — Info (works) — Premium, penalty, floor and processor gate verified

- **Evidence:** Helper probe 40/50/65/85/100 → 0.98/1/1/1.046/1.08; `processorDeliveryAcceptance` rejects below 50; `sellLivestockProduct:975` multiplies the catalog quote; `PRODUCT_PRICE_ARGS` rejects caller prices.
- **Stage:** 3, 4, 5, 6, 7
- **Fix:** No change.


## Verified working (no fix required)

`welfarePremiumMultiplier`, `WELFARE_MINIMUM_STANDARD`, `sellLivestockProduct` and `processorDeliveryAcceptance` are all live. The 65% premium floor and 50% minimum standard are enforced at sale and delivery, and the sale payload reports the applied score and multiplier. Caller-supplied prices and welfare labels are ignored.

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year is crop-only, so no low- or high-welfare sale was dispatcher-observed; committed lens evidence is seed 3 and premium-proxy based.
