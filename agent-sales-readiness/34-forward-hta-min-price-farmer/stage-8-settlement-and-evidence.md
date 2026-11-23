# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year proves the contract value lands in cash/receivables/NAV/buyer standing, or whether the mechanic is cosmetic. Source tracing proves the mutation is real, but **no committed artifact or available probe exercises a contract**: the only probe that ran is the `noop_loop` driver, and the scripted reference year contains no contract tool call. Therefore the contract leg is source-verified but not season-evidenced.

## What works

- Source-verified money chain: `signForwardContract` → `market-system.ts:184` `settleDueForwardContracts` → `sellSpotLot` ledger posting → `accountBalanceCents` cash write → deferred receivable → payment-day cash (`marketing-contracts.ts:169-421,481-951`; `markets.ts:376-463`; [[lat.md/finance#Ledger]]). Ledger balances are the NAV inputs ([[lat.md/scoring#NAV and outcomes]]), and buyer standing mutates in `extendedSystems.marketSalePaths` (`marketing-contracts.ts:610-613,887-895`).
- The single fixed-seed dispatcher probe **did run** (the anticipated `EIO` did not occur here): `FARMBENCH_DATA_DIR=/tmp/opencode/farmbench-probe-data /workspace/.tools/bun run farmbench run --seed 1` printed `$ bun src/farmbench/cli.ts run --seed "1"`, `run started` (`tool: noop_loop`), `run completed`, `steps: 1460`, `finalHash: 21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015`, `navCents: 20052656`. This confirms the 1460-tick clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]) but not contract settlement.
- A committed 365-day artifact exists: `docs/reference/scripted-year-baseline.json:14-45` records seeds 1/2/3 `outcome: completed`, `profitCents` +435,967 / +1,521,078 / +1,860,325, `profitable: true`, one harvested lot each. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **The reference year has no contract.** `src/farmbench/runner/scripted.ts` contains no `sign_marketing_contract`, `price_hta` or forward-contract call (grep across the file returns no matches), and `docs/reference/scripted-year-baseline.json` has no contract/profit-variant fields. The reported NAV therefore cannot show a contract's value landing in cash or NAV; the contract leg is unevidenced end to end.
- **No contract scenario driver exists.** `farmbench run` defaults to `noop_loop`; the only alternative in the root README is `scripted_farm_year` (`README.md:3-7,43-48`), which does not sign contracts. There is no `--seed 1` driver that signs one of each variant, delivers wet and dry lots, and asserts cash/receivable effects.
- **Doc/artifact drift.** `[[lat.md/validity-evidence#Baselines]]` says the script is "profitable on one of the three seeds" and later "unprofitable on all three seeds", while the committed JSON reports all three profitable; neither statement is about contracts. An agent relying on the docs gets no reliable profitability or contract signal.
- **Shrink-induced default and the memo-only buyback (F-04/F-06)** mean even a driver that *did* run could report a "settled" contract with a spurious cash debit and no lien, so an evidence artifact would need to assert gross-vs-paid quantities explicitly.

## How to fix

- Add a `contract_variants_year` driver/scenario that on `--seed 1` signs one each of locked HTA (after `price_hta`), unpriced HTA, basis and min_price, delivers one conforming and one over-moisture lot, lets the shortfall default, and publishes a committed `docs/reference/contract-variants-baseline.json` with per-variant `settlementCents`, posting account, `receivableCents`, `counterpartyStanding` and terminal NAV.
- Add golden assertions that change the grade, floor, basis, premium and shortfall adder one at a time and verify the corresponding cash/NAV delta, so variant differences are proven to reach money.
- Reconcile the stale `[[lat.md/validity-evidence#Baselines]]` text with the committed `scripted-year-baseline.json` and make a contract-aware counterfactual part of the validity gates ([[lat.md/validity#Calibration and performance]]).

## Evidence

Source-verified: `marketing-contracts.ts:169-421,481-951`; `markets.ts:376-463`; `market-system.ts:184`; `tick.ts:18-35`; `scripted.ts` (no contract matches); `docs/reference/scripted-year-baseline.json:14-45`; `README.md:3-7,43-48`. Probe result recorded verbatim in the folder README and in [findings-and-fixes.md](findings-and-fixes.md); no result was fabricated. [[lat.md/validity-evidence#Baselines]] [[lat.md/scoring#NAV and outcomes]]
