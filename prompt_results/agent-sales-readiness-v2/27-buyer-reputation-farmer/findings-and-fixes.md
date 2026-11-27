# Findings and fixes — buyer-reputation farmer

Severity-ranked, source-verified findings for the counterparty scores move effective price and terms, defaults blacklist buyers lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**MOSTLY WORKS — score-to-price, score-to-terms, default recording and blacklist enforcement are live across sale tools; evidence is proxy-based and the prompt's named gate helper is narrower than implied.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Medium** | Lens counterfactual uses neighbour standing, not counterparty reputation | 8 |
| F-02 | **Low** | buyerChannelGate is the honey band gate, not the blacklist gate | 7 |
| F-03 | **Low** | Terms multiplier not published in observation | 1 |
| F-04 | **Info (works)** | Reputation price, default, blacklist and contract gates verified | 2, 3, 4, 5, 6, 7 |

---

## F-01 — Medium — Lens counterfactual uses neighbour standing, not counterparty reputation

- **Evidence:** `lifecycle-drivers-environmental.ts:1210` `neighbourLens('27-buyer-reputation-farmer','neighbour standing',95,15)`; committed seed-3 artifact `deltaCents=224000`.
- **Stage:** 8
- **Fix:** Drive the lane from `COUNTERPARTY` scores and a default/blacklist event; publish seed-1 deltas.

## F-02 — Low — buyerChannelGate is the honey band gate, not the blacklist gate

- **Evidence:** `apiary-quality.ts:867` is called only by `registry-livestock-sales.ts:877` for honey; blacklist enforcement is `buyerStandingBlock` (`buyer-standing.ts:129`) at six sale call sites.
- **Stage:** 7
- **Fix:** Correct the prompt/symbol pairing; no code change required.

## F-03 — Low — Terms multiplier not published in observation

- **Evidence:** `observe.ts:1550-1562` exposes score/band/standingBand but not `termsMultiplier` (`reputation.ts:112`).
- **Stage:** 1
- **Fix:** Add `priceMultiplier` and `termsMultiplier` to `buyerStanding.counterparties`.

## F-04 — Info (works) — Reputation price, default, blacklist and contract gates verified

- **Evidence:** Helper probe price/terms 15/50/85 → 0.965/1/1.035 and 0.93/1/1.07; `recordDefaultReputation:255` + blacklist push `marketing-contracts.ts:883,1266`; `buyerStandingBlock` call sites in spot/direct/elevator/forward/lot-sale paths.
- **Stage:** 2, 3, 4, 5, 6, 7
- **Fix:** No change.


## Verified working (no fix required)

`COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `recordDefaultReputation`, `counterpartySalePriceCents`, `settleDueForwardContracts` are all live. Prices and terms move with persisted scores, defaults blacklist buyers, and blacklisted buyers are blocked from spot, elevator, direct, lot and forward settlement. Caller prices are rejected by the sale handlers.

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year is crop-only, so no default/blacklist sale rejection was dispatched; committed lens evidence is seed 3 and neighbour-standing proxy.
