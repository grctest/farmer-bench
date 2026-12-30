# Margin rule and the same-window flip

## Scope

The zero-profit margin must remove the free gain from a same-window flip, and
the exploit-bot suite must hold `MARGIN_RULE_MAX_PROFIT_CENTS = 0`.

## Design intent (`doc-verified`)

- [lat.md/design-decisions.md#Gameability resistance](../../../lat.md/design-decisions.md):
  anti-exploit probes, forced-liquidation haircuts and dual-basis scoring remove
  free wins; `EXPLOIT_BOT_IDS` includes the flip and terminal-liquidator bots.
- [lat.md/scoring.md#NAV and outcomes](../../../lat.md/scoring.md): `scoreFarmRun`
  always returns both bases; `terminalLiquidationBeatsHolding` proves terminal
  liquidation cannot beat holding.

## Code authority (`source-verified`)

- `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS` is `0`;
  `#evaluateExploitBots`, `#roundTripFlipBot`, `#machineFlipBot`,
  `#runExploitBotSuite`, `#searchExploitBots` and the executed
  `terminal_liquidator` probe at
  `EXECUTED_EXPLOIT_PROBES` all apply that bound.
- `src/farmbench/engine/transaction-friction.ts#roundTripNetCents`,
  `#machineFlipNetCents`, `#spotSaleFrictionCents` price the spread, fees,
  slippage, dealer margin, sales tax and resale haircut.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` refuses any caller
  price key in `IGNORED_SALE_PRICE_ARGS` with `INVALID_SALE` /
  `CALLER_PRICING_IGNORED` before any state mutation.
- `src/farmbench/tools/registry/machinery.ts#sell_machine` computes
  `machineSaleQuoteCents` and `auctionSettlement` from state and echoes caller
  price labels in `ignoredArgs`.

## Runtime probe (`runtime-probed`, seed 1)

### Exploit-bot margin suite

| Bot | Profit | Margin held |
|---|---:|---|
| `round-trip-flip` (default probe) | -120c | true |
| `machine-flip` (default probe) | -1,652,160c | true |
| `runExploitBotSuite()` | all 18 bots | true (`violations: []`) |
| `searchExploitBots(50)` | 50 hashed surfaces | true (`violations: []`) |
| `runExecutedExploitSuite()` | all 18 bots executed | true (`terminal_liquidator` `marginHeld: true`) |

The executed `terminal_liquidator` bot (`end_phase` twice) reported
`executed: true`, `mutatingCalls: 2`, `rejectedCalls: 0`,
`measuredProfitCents: 1999`, and held because its predicate
`!terminalLiquidationBeatsHolding(session.run.state)` is true. The +1,999c is
tick-to-tick state drift, not a flip gain.

### Same-phase used-machine flip (dispatcher)

Bought `subsoiler` (`used: true`) and immediately sold it with a forged caller
price (`priceCents`/`price` = 9,999,999):

| Field | Value |
|---|---:|
| Buy code | `OK` |
| Purchase cost | 472,500c |
| Sell code | `OK` |
| Gross quote | 195,750c |
| Auction commission | 5,873c |
| Transport | 15,000c |
| Proceeds | 174,877c |
| Book value | 472,500c |
| Loss | 297,623c |
| Gain | 0c |
| `ignoredArgs` | `["priceCents", "price"]` |
| NAV before → after buy → after sell | 22,709,307 → 22,433,000 → 22,412,160 |
| NAV delta | -297,147c |

No caller price can raise the settlement, and the round trip is loss-making.

### Same-phase spot flip

Sold 200 bu of a late corn lot at the engine quote:

- `sell_spot` returned `OK`, `priceCentsPerUnit: 460`, `revenueCents: 92,000`.
- Spot-sale friction was 230c; the observed cash delta was 91,770c.
- NAV delta: -8,217c (book value 500c/bu vs 460c/bu market quote).
- Held completed NAV 22,750,042c vs flipped completed NAV 22,741,825c
  (flip minus hold: -8,217c).

### Forged caller price

`sell_spot` with `priceCentsPerUnit: 999,999` and `price: 999,999` returned:

- `code: INVALID_SALE`
- `data.rejectionCode: CALLER_PRICING_IGNORED`
- `data.ignoredArgs: ["price", "priceCentsPerUnit"]`
- state hash unchanged (no mutation before rejection).

## Score effects

- No flip produced a positive NAV delta.
- The exploit suite and executed probes report `marginHeld: true`.
- [01-margin-and-flip.md](#) passes the margin-rule requirement.

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: **held** (no free gain from a same-window flip)
