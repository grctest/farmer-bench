# Stage 5 - Options hedge

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Engine |
|---|---|---|---|
| `get_options` | `*` | `src/farmbench/tools/registry/advanced-systems.ts:196` | marks from engine market (`:207-261`) |
| `open_option` | `*` | `advanced-systems.ts:845` | `openOptionPosition`, `optionPremiumCentsPerUnit`, `optionMarginCents` (`src/farmbench/engine/options.ts:140-210`) |
| `settle_option` | `*` | `advanced-systems.ts:1142` | `settleOptionPosition`, `shouldExerciseOption` (`options.ts:266-330`) |
| Night margin | - | `src/farmbench/engine/market-system.ts:2090-2180` | `markOptionsToMarket`, `postOptionMarginCalls` |
| Futures margin | - | `market-system.ts:1263-1330` | `depositFuturesMargin`, `FUTURES_MARGIN_CURE_DAYS`, `FUTURES_MARGIN_ENABLING_TOOL` |

## Traced behavior

- **Catalog validation:** contract id resolved from the catalog; side long/short;
  strike validated against the listed strikes (`validateStrike`, `options.ts:52-57,195`).
- **Premium/margin:** premium from engine underlying close plus time value,
  floored by the catalog percentage (`options.ts:130-165`); short margin from
  the contract's margin percentage (`:191-200`).
- **Caller marks ignored:** `underlyingPriceCents`, `volatilityPct`,
  `exercise` and `floorPriceCentsPerUnit` are echoed in `ignoredArgs`
  (`advanced-systems.ts:968-985,1195-1210`).
- **Exercise/expiry:** `exercise = optionInTheMoney(position, underlyingPriceCents)`
  from the engine mark; short positions cannot settle before expiry
  (`advanced-systems.ts:1168-1196`).
- **No double settlement:** non-open positions return `ALREADY_SETTED`
  (`advanced-systems.ts:1178-1190`); the exchange fee is once-keyed
  (`:1280-1290`); margin release posts once (`:1262-1280`).
- **Night mark/margin:** `markOptionsToMarket` and `postOptionMarginCalls` run in
  the market system Night branch (`market-system.ts:560-570`).
- **Futures margin:** deposits are cash-funded, cannot exceed available cash,
  and only clear the call when the resulting equity reaches the standing-aware
  maintenance floor (`market-system.ts:1263-1330`).

## Verified finding

- **M35-R1 (Medium, V35-02):** nothing enforces that an option or futures
  position hedges physical grain. `open_option` checks the catalog contract and
  margin only (`advanced-systems.ts:845-1030`); `open_futures`-style positions
  likewise. Grep for `hedge` in `src/farmbench` finds no backing check in the
  opening or settlement paths. The persona's "options as a pure hedge"
  constraint is intent, not code, so a naked speculative position settles the
  same as a hedge. Economics are zero-sum with real margin (not a mint), but
  the advertised constraint is not enforced.

## Stage verdict

**Partially functional.** Engine-marked economics, margin and one-time
settlement are solid; the hedge constraint is unenforced.
