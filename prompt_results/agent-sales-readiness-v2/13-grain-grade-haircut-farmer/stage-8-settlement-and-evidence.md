# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Source-verified evidence
 The value flow is real, not cosmetic. Chain: canonical table (`grade-discounts.ts:21-83`) -> `qualityAdjustedPriceCents` (`market-sale-paths.ts:158-166`) -> `settledLotPriceCents` (`:205-290`, called at `:215`) -> `spotQuoteForLot` (`markets.ts:721-791`, called at `:763`) -> `sell_spot` (`markets-tool-sell-spot.ts:522-557`, `:613-635`) -> `sellSpotLot` (`markets.ts:794-928`). `sellSpotLot` posts `revenueCents` to `cash` or `receivables` (`:865-871`, `:905-910`), updates `finance.cashCents` (`:912-917`), and `sell_spot` then records buyer sale standing via `recordBuyerSale` (`markets-tool-sell-spot.ts:636-640`). A zero market quote cannot be lifted by a lot value or counterparty floor (`market-sale-paths.ts:219-229`). [[lat.md/scoring#NAV and outcomes]] and [[lat.md/enterprise-economics#Chains and sale paths]] describe the cash/NAV consequences.

## Runtime boundary
 A 365-day `--seed 1` dispatcher run was **not** executed in this audit; no observed cash figure is claimed. Evidence is the live-caller chain above plus the 365-day horizon documented in `README.md:3-5` and `lat.md/season-workflows.md#Planning`. `docs/reference/scripted-year-baseline.json` is the published reproducible no-op/scripted baseline, not proof of this grade lens.

## Fix for evidence completeness
 Add a counterfactual lane that sells the same seed-1 lot at two grades (e.g. `US No. 1` vs `sample`) through `sell_spot` and asserts the `cash` delta equals `quantity × price × 0.15` within rounding, recorded under `lat.md/validity-evidence#Counterfactual lens harness`.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
