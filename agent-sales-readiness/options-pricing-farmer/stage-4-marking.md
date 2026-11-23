# Stage 4 — Marking

The question for this stage is whether `optionMarkValueCents` marks the position against a live close each night. It does mark against the engine price — but only when `get_options` is called, on demand, in a read-only tool. No nightly system writes a mark, `OptionsPositionState` has no mark field, and settlement and margin calls read `marketPrice` directly rather than the mark helper. The agent can *see* a daily mark, but nothing in the simulation acts on it.

## What works

- `get_options` marks every position live: it reads `marketPrice(market, position.underlyingCropId)` (`src/farmbench/tools/registry/advanced-systems.ts:137-140`) and returns `intrinsicValueCents` and `markValueCents` computed from that price and the current clock day (`:144-153`). The seed-1 probe showed `underlyingPriceCents: 460`, `intrinsicValueCents: 0`, `markValueCents: 4000`. [[lat.md/events-markets#Markets and prices]]
- The engine close is fresh at Night: `createMarketSystem` calls `stepMarketPrices` (`src/farmbench/engine/market-system.ts:135`) and records `lastClose`; `CANONICAL_SYSTEM_ORDER` puts `markets` before `finance` (`src/farmbench/engine/tick.ts:18-36`), so any Night consumer sees the stepped close. `marketPrice` is a direct read of `state.pricesCents` (`src/farmbench/engine/markets.ts:325-327`). [[lat.md/simulation#Tick ordering]]
- The settlement path also uses the engine close rather than a stale stored mark: `advanceFinancialLifecycles` calls `marketPrice(next.market ?? createMarketState(), position.underlyingCropId)` at expiry (`src/farmbench/engine/financial-lifecycle.ts:75-79`). [[lat.md/finance#Lifecycles and reports]]

## What is broken or missing for an AI agent

- **F-02 — no persisted mark and no nightly marking.** `OptionsPositionState` (`src/farmbench/engine/state/advanced-systems-state.ts:128-145`) has `premiumCentsPerUnit`, `marginCents`, `realizedCents`, dates and status, but **no `markValueCents` or last-mark date**. Nothing writes a mark during `runTick`; the only production caller of `optionMarkValueCents` is the `get_options` read tool (`advanced-systems.ts:148-153`). [[lat.md/tools#Observations]]
- **Marks are computed for closed positions too.** After `settle_option` the probe's `get_options` still returned `status:'exercised'` with `markValueCents: 4000` and `intrinsicValueCents: 0` — a stale-looking mark on a position that can no longer change value, because the read tool maps over all positions (`advanced-systems.ts:136`) and filters only for `openPositions` count (`:161-163`).
- **Margins use price, not the mark helper.** The Night margin-call branch computes its own `mark = marketPrice(...)` (`financial-lifecycle.ts:154-156`) and never calls `optionMarkValueCents`, so even the mark that *is* live is not the one used for risk decisions.
- **No alert or history.** `buildObservation` (`src/farmbench/engine/observe.ts:669-1226`) has no option mark alert, and the notice stream only carries `OPTION_AUTO_SETTLED` / `OPTION_MARGIN_CALL` events (`financial-lifecycle.ts:127-134,182-189`), not daily mark changes. An agent relying on prompt-level observations cannot trend its book without repeatedly calling `get_options`.

## How to fix

- Add optional `markValueCents`, `markYearIndex`, `markDay` and `markPriceCents` to `OptionsPositionState` (`advanced-systems-state.ts:128-145`) and write them in a Night step that calls `optionMarkValueCents(position, marketPrice(...), clock.yearIndex, clock.day)` for open positions — e.g. beside `advanceFinancialLifecycles` in `financial-lifecycle.ts:71-136`.
- Make `get_options` return the persisted mark and date for open positions and omit/zero the mark for `status !== 'open'`, so a closed book cannot look live.
- Have the margin-call branch reuse the persisted mark (or the same helper) instead of an independently derived `marketPrice`, and add an `OPTION_MARK` alert source to `buildObservation` with `enablingTool: 'get_options'`.

## Evidence

Seed-1 probe: `get_options` after open → `markValueCents: 4000`; after settle → `status:'exercised'` still `markValueCents: 4000`; caller mark 1e9 ignored. Source-verified: `advanced-systems.ts:136-163`; `options.ts:137-183`; `advanced-systems-state.ts:128-145`; `financial-lifecycle.ts:75-79,154-156`; `market-system.ts:135`; `tick.ts:18-36`; `markets.ts:325-327`. Probe ran successfully (folder README, F-11).
