# Stage 8 — Settlement and evidence

The final question is whether grade and standing value actually lands in cash, receivables, NAV or buyer standing over a fixed-seed year, or is cosmetic. **Mixed.** Source wiring proves that a honey sale posts cash and reputation and that grade feeds a NAV book adjustment; pollination settlement posts cash too. But no committed fixed-seed artifact exercises a honey sale, and the single attempted `--seed 1` probe aborted before producing any season state, so end-to-end value flow is verified by code, not by a reproducible year.

## What works

- Sale settlement is a real mutation: `sellLivestockProduct` posts `cash` debit and `livestock_sales`/`inventory` credits (`src/farmbench/tools/livestock/registry-livestock-sales.ts:643-671`), recomputes `finance.cashCents = accountBalanceCents(ledger,'cash')` (`:676-679`), and calls `recordSaleReputation(..., 'processor', revenueCents)` (`:673-685`). Grade and band multipliers enter `revenueCents` at `:551-557`, so they reach cash. [[lat.md/finance#Ledger]]
- Harvest itself books graded value: inventory debit and `livestock_sales` credit at `src/farmbench/tools/livestock/registry-apiary-harvest.ts:238-252`, with the graded `valueCents` written onto the lot (`:180-181,257-266`).
- NAV is genuinely grade-sensitive: `environmentalQualityBreakdown` adds `honeyGradeCents` per graded colony (`src/farmbench/engine/scoring.ts:298-315`), `environmentalQualityCents` feeds `collectRawSums` (`:321-322,387`) and `computeNav` (`:477-482`). The `honey_grade` counterfactual compares careful (A) vs control (processing) NAV directly (`src/farmbench/runner/lifecycle-drivers.ts:605-615,666-681,698-715`). [[lat.md/validity#Calibration and performance]]
- Pollination settlements post cash to `livestock_sales` and write derived buyer standing back onto colonies on settlement night (`src/farmbench/engine/bees.ts:964-1055`), so standing has a state-settlement path. [[lat.md/community-welfare#Counterparty reputation]]

## What is broken or missing for an AI agent

- **No committed honey-sale year.** The only 365-day reference result (`docs/reference/scripted-year-baseline.json:14-44`) is the `scripted_farm_year` driver: seeds 1/2/3 are profitable (435967 / 1521078 / 1860325 cents, all `profitable:true`) but record exactly one harvested *crop* lot. The scripted driver's only `sell_product` call sells eggs (`src/farmbench/runner/scripted.ts:618-630`); it never establishes colonies, harvests honey or checks a buyer band. The profit says nothing about the persona's edge. [[lat.md/validity-evidence#Baselines]]
- **The apiary driver never sells.** `apiary_season_loop` (`src/farmbench/runner/lifecycle-drivers.ts:101-106,803-810`) runs one tool call — `manage_bees action:inspect` — every day through nectar season. No harvest, no grade, no standing gate, no sale. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **The grade counterfactual bypasses the tool surface.** `applyEnvironmentalLens(..., 'honey_grade', arm)` writes `honeyGrade: 'A' | 'processing'` directly onto colony objects (`lifecycle-drivers.ts:666-681`) before calling `computeNav`; it proves the NAV book term, not that an agent can earn or sell the grade.
- **Standing value is only partly settled.** Because `premiumPct` is dropped (stage 4), the band contributes only the hardcoded preferred 1.06 and capacity tiers; there is no receivable from a honey sale and no band-based reputation gain beyond `recordSaleReputation('processor', …)` (`registry-livestock-sales.ts:673-685`). A `reliable` band's +2% never reaches cash or a badge.
- **Probe unavailability (F-10).** The single fixed-seed attempt `/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1` printed `run started` and then `Canonical JSON does not allow values of type undefined`, exit 1. The brief's predicted `EIO reading .../src/farmbench/core/rng.ts` did not reproduce; no probe result was fabricated and no alternative probe was run.

## How to fix

1. Add a `honey_grade_bands` lifecycle driver that, through public tools only, establishes colonies, harvests at two moisture/purity settings, checks standing via `get_apiary_quality`, and sells via `sell_product` under at least two bands; publish its seed-1 cash, cap outcomes and NAV into a new reference artifact (e.g. `docs/reference/honey-bands-baseline.json`) and verify it in `scripts/check-reference-year.ts`.
2. Add a counterfactual asserting cash order preferred > reliable > watch for an identical lot, and that a C-grade lot settles strictly below an A-grade lot by the single published grade factor (after F-04).
3. Extend `recordSaleReputation` usage or add a buyer-standing reward on honourable honey sales so the persona's standing work has a durable, settled effect beyond a per-sale multiplier (see [[lat.md/community-welfare#Counterparty reputation]]).
4. Re-run the fixed-seed probe once the `Canonical JSON does not allow values of type undefined` driver-start failure is diagnosed; record the real output rather than inferring it.

## Evidence

Source-verified: `registry-livestock-sales.ts:551-557,643-686`; `registry-apiary-harvest.ts:180-181,238-266`; `scoring.ts:298-315,321-322,387,477-482`; `bees.ts:964-1055`; `lifecycle-drivers.ts:101-106,605-615,666-681,698-715,803-810`; `scripted.ts:618-630`; `docs/reference/scripted-year-baseline.json:14-44`; `README.md:3-7`. Probe: one `--seed 1` scripted-driver attempt, aborted as described (F-10).
