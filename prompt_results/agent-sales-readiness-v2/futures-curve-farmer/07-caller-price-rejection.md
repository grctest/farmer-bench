# 07 — Caller-price rejection

**Question:** is a caller-supplied curve price rejected in favour of the engine
quote?

**Verdict:** **Working.** Every price-bearing futures tool derives its price from
the engine; forged prices do not move entry, exit or roll, and unknown price
fields are rejected at the schema boundary on `roll_futures`/`close_position`.
One minor echo gap exists on `buy_futures`.

## Design intent

- `lat.md/events-markets.md#Markets and prices`: every quote is state-derived and
  a forged quote cannot move cash.
- `lat.md/marketing-channels.md`: caller terms are clamped/ignored and reported
  in `ignoredArgs`; `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`
  lists the caller-price aliases that are never authoritative.

## Source trace

- `buy_futures` reads only `crop`, `qty`/`quantityBu`, `side`, `deliveryDay`; it
  never reads a price field. `priceCents` is stripped/echoed by the dispatcher's
  `src/farmbench/runner/tool-validation.ts`.
- `close_position` computes `exitPrice = futuresMarkPriceCents(...)`, ignoring
  any input price.
- `roll_futures` computes both `exitPriceCents` and `entryPriceCents` from the
  engine and has a closed schema that rejects unknown price keys.
- `futuresQuoteCents` is the only quote authority; no tool accepts a price
  override.

## Runtime evidence (seed 1)

From `probes/probe-futures-curve.seed1.ts`:

- `BUY_NEAR_FORGED_PRICE` — `priceCentsPerBu: 1, entryPriceCents: 1` produced
  `entryPriceCents: 470` (the curve quote) with `spotPriceCents: 460`. The forged
  values did not change the entry, notional, margin or fee.
- `SAME_INSTANT_ROUND_TRIP` — `close_position {positionId, priceCents: 1}` returned
  `exitPriceCents: 458`, `pnlCents: 0`, and `ignoredArgs: ["priceCents"]`; the
  cash return matched the engine mark minus the 229c fee.
- `ROLL_CALLER_PRICE_REJECTED` — `roll_futures` with `entryPriceCents: 1,
  exitPriceCents: 1` returned `VALIDATION_ERROR` ("must NOT have additional
  properties").
- `ROLL_CLEAN_ARGS` — without those fields the roll succeeded at engine quotes
  (419 → 456), confirming the engine quote is the only price source.
- `probe-futures-curve-yearwrap.seed1.ts` — a buy at day 300 priced d30 at the
  engine 468c and stored it, with no caller price involved.

## What works

- Forged prices never influence futures entry, mark, close or roll.
- `close_position` echoes the ignored `priceCents` alias back to the caller.
- `roll_futures` fails closed on unknown price keys.

## What is broken or missing

- **Echo gap (low, F-05):** `buy_futures`'s generated schema accepts
  `priceCentsPerBu` and `entryPriceCents`, and the handler silently ignores them
  without adding them to `ignoredArgs`. An agent that supplies them sees
  `ignoredArgs: null`, which can look like the price was used. The only alias
  echoed on `buy_futures` is `priceCents`.
- `buy_futures` also accepts a wide generic schema surface (many unrelated keys
  such as `animal_id`, `policy_id`) that are harmless but noisy for an LLM.

## Fixes

- Add `priceCentsPerBu`, `price_cents_per_bu`, `entryPriceCents` and
  `entry_price_cents` to `CALLER_ATTESTATION_ARG_KEYS` /
  `REJECTED_PRICE_ARG_KEYS` in `src/farmbench/runner/tool-validation.ts` (and
  `IGNORED_SALE_PRICE_ARGS` in `src/farmbench/engine/markets.ts`) so the
  dispatcher echoes them in `ignoredArgs`.
- Prefer an explicit hand-written `inputSchema` for `buy_futures` listing only
  `crop`, `qty`/`quantityBu`, `side`, `deliveryDay`.
- Regression test: each price alias supplied to `buy_futures` is echoed and the
  entry equals `futuresQuoteCents`.

