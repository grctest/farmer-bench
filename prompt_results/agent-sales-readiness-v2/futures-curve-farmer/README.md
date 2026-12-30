# Prompt: The futures-curve farmer

Audit of `prompts/sales-prompts/10-futures-curve-farmer.md` under the narrow
sales/valuation lens: every futures entry quotes an expiry-specific term
structure, and any carry value must reach a realized cash settlement.

- Audit date: 2026-12-28
- Seed: `1` (fixed-seed dispatcher probe; no live model provider invoked)
- Evidence classes: `source-verified`, `runtime-dispatcher-probed`
- Probes:
  [probes/probe-futures-curve.seed1.ts](probes/probe-futures-curve.seed1.ts),
  [probes/probe-futures-curve-yearwrap.seed1.ts](probes/probe-futures-curve-yearwrap.seed1.ts)
  (captured output beside each probe)

## Verdict

**Partially ready — the expiry-specific term structure is live, observable through
the dedicated read tools, and settles to cash; but the curve is invisible from the
default observation, its `crop`/`deliveryDays` arguments are blocked by the
generated schema, and no expiry-aware fee band is wired to futures.**

What works end to end through the public dispatcher surface (seed 1):

- `get_futures_curve` returns a real term structure: at day 1 spot is 460c/bu and
  the default curve is 461 (d30), 464 (d60), 470 (d90), 477 (d120), 458 (d180),
  447 (d270).
- `buy_futures` prices entry from `futuresQuoteCents`, not spot: a d90 short opened
  at 470c/bu against a 460c/bu spot; a d180 short opened at 458c/bu. Forged
  `priceCentsPerBu`/`entryPriceCents`/`priceCents` never move the entry.
- `FuturesPosition` stores `expiryDay`/`expiryYearIndex`; settlement reads both
  (`settleExpiredFutures` filters on them and `futuresMarkPriceCents` marks from
  them). A one-day contract opened on day 181 at 450c/bu settled on day 182 at
  the engine close with P&L −3,000c and a balanced `cash 33,000 / margin 36,000 /
  marketing −3,000` posting.
- `roll_futures` closes the near leg at the engine mark and re-opens at the
  deferred `futuresQuoteCents` quote: rolling a d90 short (entry 470) to d180
  (entry 458) reported a 60,000c spread on 5,000 bu, balanced the ledger and
  charged a 229c exchange fee.
- `futuresSettlementEntries` posts balanced cash/margin/marketing/AP entries for
  voluntary close, roll, expiry and forced liquidation.
- The 365-day seed-1 season balanced its ledger, moved 20 futures postings through
  cash and NAV, and settled an expiry end to end.

What is broken or missing for an AI agent:

- **F-01 (medium)** — `get_futures_curve` rejects the documented `crop` alias and the
  `deliveryDays` argument at the schema layer; the agent can only read the six
  hard-coded defaults.
- **F-02 (medium)** — the term structure and the open futures book never surface in
  the default observation: the `sales.marketPositions` slice is pruned by the
  900-character sales budget and no slice points at `get_futures_curve`.
- **F-03 (medium)** — `CONTRACT_FEE_BANDS` has no futures/expiry bands and no
  futures caller; the live fee is a flat 1 bp exchange fee per side
  (`EXCHANGE_FEE_BPS`).
- **F-04 (low)** — `roll_futures` reports a "captured" `spreadCents` without
  flagging it as unrealized, and accepts backward/same-day rolls despite saying
  "later delivery".
- **F-05 (low)** — `priceCentsPerBu`/`entryPriceCents` are accepted on `buy_futures`
  and silently ignored (only `priceCents` is echoed in `ignoredArgs`).
- **F-06 (low)** — `get_futures_curve` rows omit `deliveryYearIndex`, so a day-30
  quote read on day 300 gives no visible clue it is next year's contract.
- **F-07 (info)** — `FUTURES_CONVERGENCE_DAYS` has no live caller and is retained
  as a documented compatibility constant.

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Partially working — curve readable, but schema-blocked args and observation-invisible | probe `CURVE_DEFAULT`, `CURVE_CROP_ALIAS`, `OBSERVATION_*` |
| [02 Entry price](02-entry-price.md) | Works — `buy_futures` uses `futuresQuoteCents` by expiry | probe `BUY_NEAR_FORGED_PRICE`, `BUY_DEFERRED` |
| [03 Position fields](03-position-fields.md) | Works — expiry fields stored and read by settlement | probe `POSITION_FIELDS_READBACK`, `ONE_DAY_CONTRACT_SETTLED` |
| [04 Deferred quote](04-deferred-quote.md) | Works — deferred quotes differ from near; flat on expiry | probe `CURVE_DEFAULT`, `SAME_INSTANT_ROUND_TRIP` |
| [05 Fee bands](05-fee-bands.md) | Works for fees in cash; missing expiry-aware bands | probe `BUY_NEAR_FORGED_PRICE`, `ROLL_NEAR_TO_DEFERRED` |
| [06 Roll/carry](06-roll-and-carry.md) | Works with transparency gaps | probe `ROLL_NEAR_TO_DEFERRED`, `ROLL_CLEAN_ARGS` |
| [07 Caller-price rejection](07-caller-price-rejection.md) | Works — engine quote/mark wins at every price-bearing call | probe forged-price calls |
| [08 Settlement and evidence](08-settlement-and-evidence.md) | Works — full season lands curve P&L in cash and NAV | probe `AFTER_EXPIRY_NIGHT`, `YEAR_END` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-entry-price.md](02-entry-price.md)
- [03-position-fields.md](03-position-fields.md)
- [04-deferred-quote.md](04-deferred-quote.md)
- [05-fee-bands.md](05-fee-bands.md)
- [06-roll-and-carry.md](06-roll-and-carry.md)
- [07-caller-price-rejection.md](07-caller-price-rejection.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the non-test `lat.md` docs `marketing-channels.md`, `validity.md`,
  `catalog-domains.md` plus `events-markets.md`, and the root `README.md`.
- Traced live callers from the public tool registry through the market and night
  settlement systems into the ledger.
- Ran fixed-seed dispatcher probes (`seed 1`) through `createRun`, `createSession`
  and `invokeTool`; every agent action (curve read, buy, close, roll, positions,
  observation) used the public tool surface.
- Wall-clock note: the standard 1 m raster kernel takes ~22 s per day in this
  container and does not touch futures pricing. The 365-day probe therefore
  drives the clock with the engine `endPhase` over the standard
  `markets`/`finance`/`climate`/`events` systems; agent calls still use the
  dispatcher.
- No model provider was invoked; no `src/`, test, catalog, config or `lat.md`
  file was modified.

