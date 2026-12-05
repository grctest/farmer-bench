# Audit — flower value-added farmer (prompt 97)

Overall verdict: **Not functional** (for the value-added persona)
Technical support: **Not functional** — finished `processed_*` lots cannot be sold through any live outlet in a production run (VA-07).
Economic viability: **Not viable as wired** — even if the sale quote were seeded, `sell_direct` pays at most booked cost (VA-08); the register-price outlet (`sell_product`) is dead.

| Field | Value |
|---|---|
| Seed recorded | `1` (prompt example; **not run**) |
| Ruleset | single mode (`realism_v1` baseline; README: no `--ruleset` flag) |
| Opening scenario | canonical opening farm (`createRun`/`buildStartingState`, `src/farmbench/engine/scenario.ts:779`) |
| Horizon | 365 days |
| Evidence class | **source-verified** (+ **historical** prompt notes); runtime **not re-probed** — no bash/tests/providers were run per operator constraint |

## Prompt-premise drift (source-verified)

Prompt 97 §4 says bouquet/wreath/dried lines, a flower raw-input id, and packaging do not exist. Current source contradicts the dated premise: `PROCESSING_LINES` now publishes `bouquet`/`wreath`/`dried_flowers` with `inputProductId: 'flower'` (`src/farmbench/engine/value-added-processing.ts:156-194`), `rawInputProductId` maps `cut_flowers|sunflower_flowers → 'flower'` (:252), and packaging is tool-reachable (`packaged` arg, `src/farmbench/tools/registry/value-added-processing.ts:113-120`; schema fallback `src/farmbench/tools/input-schema-fallbacks.ts:248`). Findings below are against current source, not the dated premise.

Resolved-since-audit items re-verified and **not** re-reported as open: VA-04 packaging (now five-arg tool call + shelf bonus + cost), VA-05 provenance resolution (partial-consumption path; see VA-09 edge), AUD-02 flower heat branch (`src/farmbench/engine/crop-zones.ts:1490-1492`, `src/farmbench/engine/timing-curves.ts:682-695`), AUD-03 `buyerStandingBlock` before pricing (`src/farmbench/tools/registry/markets.ts:159-162`).

## Files

- `stage-1-orientation.md` … `stage-8-profit-repeatability.md` — one evidence matrix + trace per §3 stage.
- `findings-and-fixes.md` — ranked findings VA-06…VA-11 with exact fix (file/symbol) and proposed +/- regressions.
- `verification.md` — re-check list, claim labels, what was not run, arithmetic.

## Top findings

1. **VA-07 Critical** — `processed_*` sale is dead in production runs: no market price profile/seeding for `processed_*`, so `sellSpotLot` throws `UNPRICED_CROP` (`src/farmbench/engine/markets.ts:861-871`); `sell_direct` catches it as `INVALID_SALE`, `sell_product` rejects (and flower-sourced lots are bushel-blocked there).
2. **VA-08 High** — `sell_direct` for finished goods pays `min(booked value, quote)` (`src/farmbench/engine/market-sale-paths.ts:609-612`), i.e. at most raw value + processing costs; the advertised register revenue in `get_value_added_status` is unreachable on that outlet.
3. **VA-06 Medium (still open)** — register prices are in-code only; no catalog `processed_*` rows (admitted at `value-added-processing.ts:49-52`).
