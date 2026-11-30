# Findings and fixes — Input supplier counterparty (renewed analysis, 2026-11-30 current-source trace)

Scope: only Input supplier counterparty. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 1 finding(s) remain open.

## Open findings

### I-02 — Low — Low — (Low) — Stale availability comment claims a 0.9 neutral factor

`input-market.ts:622-623` says "a neutral record yields the published 0.9 factor, never the hard-coded full 1.0". The code uses `supplierStandingFactor = supplierScore / 100` (`:626`) → 0.5 at neutral 50 for availability, while the price path uses `reputationServiceFeeMultiplier(50) = 1.0` (`:627-628`, computed as `2 - reputationPriceMultiplier(50)` at `reputation.ts:124-126`). The comment is wrong on both numbers.

- **Fix:** `src/farmbench/engine/input-market.ts:622-623` — document 0.5 availability at neutral score and 1.0 service-fee at neutral score (or cite the constants by symbol).
- **Positive regression:** a neutral-quote order's availability equals catalog stock × 0.5, not × 0.9.
- **Negative regression:** the comment still names 0.9; the doc test must fail after the fix.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| I-01 (already resolved) | previously reported | `inputAvailability` consumes persisted standing; quotes apply `reputationServiceFeeMultiplier`; `recordInputSupplierStanding` is the single writer; `PESTICIDE_STORAGE_CENTS_PER_L`/`STORAGE_EFFICACY_HALF_LIFE_DAYS` (`sprayer-hygiene.ts`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| I-02 | Low | OPEN — Low — (Low) — Stale availability comment claims a 0.9 neutral factor |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

