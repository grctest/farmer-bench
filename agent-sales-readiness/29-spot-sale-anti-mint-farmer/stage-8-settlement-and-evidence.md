# Stage 8 — Settlement and evidence

The whole lens reduces to one question: over a real 365-day season, does an engine-quoted sale land in cash, receivables, NAV and buyer standing with an auditable trail? For the shipped scripted driver, yes: it calls `sell_spot` with lot identifiers and quantity only and the committed seed-1/2/3 baseline is profitable with a harvested lot settled. The one fixed-seed probe available here ran the no-op driver, so sale-specific settlement evidence is source-plus-artifact rather than a freshly captured sell_spot envelope.

## What works

- `src/farmbench/runner/scripted.ts:568-617` finds a harvested lot, dries wet grain through `manage_storage action=dry_batch` (`:577-590`), awaits the end of afternoon (`:593-598`), then invokes `sell_spot` with `{ lotId, crop, quantity, scheduleHaul: true }` (`:604-609`) — identifiers and quantity, no price. `ELEVATOR_REJECTED` is retried up to three times; other non-OK codes throw (`:610-616`). This is exactly the caller-safe invocation the persona is meant to use.
- `docs/reference/scripted-year-baseline.json:14-45` records `outcome: completed` for seeds 1/2/3 with `profitCents` 435967 / 1521078 / 1860325, all `profitable: true`, one `harvestedCropLots`, and distinct final hashes. `scripts/check-reference-year.ts` re-verifies opening/terminal NAVs, profit cents and lot counts against a fresh dispatcher run (described in [[lat.md/validity-evidence#Baselines]]).
- Settlement is multi-leg and real: `sellSpotLot` reduces the exact lot and posts cash/crop-sales (`markets.ts:515-538`), `recordSaleReputation` moves elevator reputation (`:539`, [[lat.md/community-welfare]]), friction and queue costs debit cash (`:544-609`), delivery-miss standing is written to `extendedSystems.marketSalePaths.counterpartyStanding` (`:632-653`), and the result reports `grossRevenueCents`, `dryingFeeCents`, `frictionCents`, `netRevenueCents` and `grade` (`:654-703`).
- NAV reflects the cash: `computeNav` folds `state.finance.cashCents` (`scoring.ts:372,476-482`), and the phase clock closes 1460 ticks per year (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`). The seed-1 probe reported `steps: 1460`, `navCents: 20052656`. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- The probe was a **no-op** driver run, so it proves clock/dispatcher plumbing but not `sell_spot`. A sale-path probe (scripted driver with `--seed 1`) was not run under the one-probe constraint; no sell result envelope, friction figure or cash delta was observed at runtime here.
- The committed baseline proves the scripted path profitable, but it reports only aggregate terminal NAV and one harvested lot; it does not publish per-sale `priceCentsPerUnit`, `effectivePriceCentsPerUnit` or `frictionCents`, so an agent cannot use it to verify "cash rose by exactly quote minus friction" externally. The post-sale fields exist on the tool result (`markets.ts:658-659,677-679`) but are not in the artifact.
- `get_market_standing` (`market-channels.ts:184-203`) exposes delivery standing, not the reputation score that changed the quote; the agent must call `get_reputation` separately (F-03).
- Profitability is a weak signal for this narrow lens: the baseline can be profitable while a caller-mint defect exists elsewhere, so a dedicated no-mint counterfactual is still needed (F-05/F-01). [[lat.md/validity-evidence#Baselines]]

## How to fix

- When runtime permits, run `bun run farmbench run --driver scripted_farm_year --seed 1` and record the actual `sell_spot` result plus opening/terminal cash and NAV; publish those per-sale fields in a new reference artifact.
- Add a counterfactual test that replays the same seed with a forged `priceCents` and asserts the call is rejected and NAV/cash unchanged.
- Extend `get_market_standing` to include the elevator reputation score and the applied `reputationPriceMultiplier`, tying buyer standing to the quote the agent reconciles.

## Evidence

Source-verified: `runner/scripted.ts:568-617`; `docs/reference/scripted-year-baseline.json:14-45`; `tools/registry/markets.ts:515-703`; `engine/scoring.ts:372,476-482`; `tools/registry/market-channels.ts:184-203`; `runner/dispatcher.ts:1368-1388`. Probe outcome (seed 1 no-op, 1460 steps, `finalHash 21cf24d5…`, `navCents 20052656`) is recorded in the folder README and in F-08; it did not exercise `sell_spot`. [[lat.md/agent-readiness]] [[lat.md/validity#Publication gates]]
