# Stage 7 — Profit (v4)

## Intended behavior

`prompts/23-forage-hay-enterprise-farmer.md` §3.7 asks whether a fixed-seed 365-day forage year pays back seed, cutting, baling and storage spoilage.

## Current state

**PARTIAL at benchmark level (source/artifact-verified, runtime not re-probed).** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit. A committed `forage_byproduct_sale` scenario shows `sell_forage` posting 1,800¢ target value flow with a balanced ledger (`:318-335`). This only partly closes v3 N2: seed 1 remains unprofitable and no forage-only 365-day baseline exists.

**Still open.** No 365-day forage-only reference scenario exists; the mechanic scenario is a short sale probe and the full reference is the mixed scripted farm. Fixed-cost/yield calibration remains external work (`lat.md/validity-evidence.md:11`). S6a also means lab quality cannot add sale premium, so a high-quality hay strategy has no revenue edge.

## Fix

Add a committed seed-1 forage year with positive hay-sale cash after calibration, and wire RFV to price (S6a). Do not add arbitrary constants.

## Verdict

The benchmark is no longer unprofitable by design; a forage-specific profitable year and quality premium remain unmeasured.
