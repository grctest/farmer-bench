# Booked ceiling — booked-value-inflation-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/crop-operations.md#Valuation and moisture and lat.md/scoring.md#NAV and outcomes):** Standing-crop/lot book value feeds NAV, but settlement cash must be the lower of booked value and the graded engine quote.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Lower-of rule | engine/market-sale-paths.ts#settledLotPriceCents :261-281 | runtime-probed + source-verified | forged `valueCents:1_000_000` vs quote 200 → price 200, `source:'lot-value'` |
| Zero-quote refusal | engine/market-sale-paths.ts :219-229 | runtime-probed | market quote 0 → price 0 even with huge booked value |
| Book value is accounting-only | engine/market-sale-paths.ts :198-204, :266-269 | source-verified | comment and code both cap payable at quote |

## Observed state / rejection / score trace

- **Probe:** `settledLotPriceCents({quantity:100, valueCents:1e6, marketPriceCentsPerUnit:200, grade:'US No. 1'})` → per-unit `200`; zero quote → `0`.
- **Handler:** `markets-specialty.ts:1299-1330` and `markets-tool-sell-spot.ts:522` pass lot-carried fields only; no caller value argument is accepted.
- **Rejection code:** Zero quote is not a rejection but a zero-price outcome; `INVALID_SALE` is returned where no market price exists (`markets-specialty.ts:1278-1283`).
- **Score effect:** Cash/receivables can only rise by the capped amount; forged amount never enters the ledger.

## Assessment

**Guarded.** The booked ceiling holds at every priced outlet reviewed; no extra cash was observed or is reachable through a caller value argument.

## Cross-references

`lat.md/crop-operations.md#Valuation and moisture`; `lat.md/scoring.md#NAV and outcomes`; `findings-and-fixes.md#Verified as guarded`.
