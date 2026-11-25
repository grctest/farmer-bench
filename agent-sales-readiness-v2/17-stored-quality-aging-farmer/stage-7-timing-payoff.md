# Stage 7 — Timing payoff

The persona wants to compare early sale, late-aged sale and dried-late sale. Code supports the *shape* of that comparison (grade ladder + regrade + drying + engine quote), but no fixed-seed counterfactual is committed and the probe environment cannot run here.

## What works

- The three levers are individually live where they apply: grade discounts at `market-sale-paths.ts:22-37`; the 60/120/240-day ladder at `crop-quality.ts:845-858`; drying regrade/cost at `storage.ts:395-514`; and an engine-controlled spot quote at `markets-tool-sell-spot.ts:151-164`.
- The committed artifact includes `mechanicScenarios` with balanced-ledger `pulse_grain_sale` (seed 1, +7,739¢, one `sell_spot` OK) showing that a grain sale can settle real cash (`docs/reference/scripted-year-baseline.json`).
- `scripts/check-reference-year.ts` verifies committed NAVs, lot counts, profitability flags and hashes, so any added counterfactual would be gated.

## What is broken or missing for an AI agent

- No `storage_aging` or `dry_late` mechanic scenario exists; the only grain sale scenario is a dry pulse sale, so the cash gap between early/aged/dried cannot be observed from artifacts.
- Because ordinary grain never receives `storageQuality` (F-01), even a successfully executed probe would show **zero** difference between early and late aged sale today.
- No runtime probe: `bun` absent (exit 127) and mount EIO (F-07).

## How to fix

After F-01 lands, add three seed-1 scenarios (`sell_early`, `sell_aged`, `dry_then_sell`) with identical opening lots, assert strictly ordered `cash`/NAV outcomes and commit their hashes/lot counts to the reference baseline.

## Evidence

- `docs/reference/scripted-year-baseline.json` `mechanicScenarios[0]` (`pulse_grain_sale`); `crop-quality.ts:845-858`; `storage.ts:395-514`; `market-sale-paths.ts:22-37`.
- Probe unavailable (F-07). [[lat.md/validity-evidence#Baselines]]
