# Stage 7 — Profit (v4)

## Intended behavior

`prompts/47` §3.7 asks whether a fixed-seed year rewards genetic discipline through sale values and punishes inbreeding through quality.

## Current state

**Works (separate from genetics, PARTIAL).** `docs/reference/scripted-year-baseline.json:19-44` seeds 1/2/3 `profitCents` = −478,835 / +945,707 / +1,469,650 with flags false/true/true; `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable (2/3 profitable) and no genetics-specific band exists.

**Broken/missing.** BG-13 still-open: genetics has no NAV bucket and no sale-price premium/discount, so index-based selection, inbreeding avoidance and embryo transfer do not pay within the year. BG-05 means offspring EPDs are constants, so there is no gain to price even if a premium existed. No full-year genetics action probe was re-run in v4; profitability is artifact-based and the wiring gaps are source-verified.

## Fix

Add EPD/inbreeding terms to sale settlement and NAV, and propagate real parent EPDs at calving (BG-05) before claiming a genetic ROI.

## Verdict

The benchmark year is profitable on seeds 2–3 (seed 1 unprofitable), but genetic discipline remains cosmetic — the persona's stated edge still has no economic channel.
