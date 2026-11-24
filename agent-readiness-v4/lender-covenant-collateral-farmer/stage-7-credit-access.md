# Stage 7 — Credit access (v4)

## Intended behavior

`prompts/43` §3.7 asks whether a fixed-seed 365-day year rewards covenant discipline with available, affordable credit and punishes breaches through remedies.

## Current state

**Works.** Credit products are reachable and caller-controlled prerequisites are closed: `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:105-329`) derives rating/prime, filing flags and product caps from state, wires per-product lags (`src/farmbench/engine/credit.ts#creditProcessingLagDays:128-141`), and honors supplier holds. The disclosed path for `government_direct` requires a denial plus a real cash-flow projection and farm plan (`finance-credit.ts:134-158`; `credit.ts:197-218`). **LC-8 PARTIAL:** `docs/reference/scripted-year-baseline.json:19-44` shows seed 1 unprofitable (−478,835¢, `profitable:false`) and seeds 2–3 profitable (+945,707 / +1,469,650¢); `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold, and `:40-54` fails closed both ways when a published flag disagrees with recomputed profit. Seed 1 remains unprofitable and no persona-specific band exists.

**Broken/missing.** **LC-6 still-open:** guarantees cannot be priced into unlocked credit. **LC-10 residual:** the denial screen from `commercialDenialReason`/`fsaFallbackProduct` is reported but does not gate approval (`finance-credit.ts:175-191,206-220,246-249`). **LC-15/LC-16 still-open:** no lender deadlines in observation and no bankability NAV reward in scoring. No full covenant-keeper 365-day probe was re-run in v4; the credit and package paths above were probe/ source-verified, the full-year NAV claim is artifact-based.

## Fix

LC-6 guarantee mutation, LC-10 screen gating, LC-15 lender observability, LC-16 scoring treatment — see `findings-and-fixes.md`.

## Verdict

Credit access is functional and honestly reported, the benchmark year is profitable on seeds 2–3 (seed 1 remains unprofitable), and bankability breaches carry real remedies; the remaining gaps are an inert guarantee lever, advisory-only screening, and missing observability/scoring rewards.
