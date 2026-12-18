# Freshness and forged references

Design: `lat.md/marketing-channels.md#Advice-led spot decisions` - three-day
`ADVICE_SIGNAL_FRESHNESS_DAYS` window, `STALE_ADVICE` for an expired signal,
`UNKNOWN_ID` for a forged one, both rejected before any cash moves.

## Source evidence

- `src/farmbench/engine/market-advice.ts#ADVICE_SIGNAL_FRESHNESS_DAYS` = 3
  (`market-advice.ts:57`); pending requests get `expires = dueAt + 3`
  (`market-advice.ts:329`).
- `src/farmbench/engine/market-advice.ts#adviceSaleDecision`
  (`market-advice.ts:485-508`) looks only in persisted `deliveredSignals` (plus the
  legacy `lastPriceSignal`), returns `UNKNOWN_ID` when absent and `STALE_ADVICE` when
  `adviceSignalFresh` fails.
- `adviceSignalFresh` (`market-advice.ts:214-225`) uses
  `infoNotExpired`, which is inclusive: an item expiring today is still current
  (`info-state.ts:337-345`).
- `src/farmbench/tools/tool-codes.ts:64` canonicalises `UNKNOWN_ID` to `NOT_FOUND`,
  so the envelope code is `NOT_FOUND` with `rawCode: UNKNOWN_ID`.
- `sell_spot` (`markets-tool-sell-spot.ts:157-180`) and `get_advice`
  (`info-advice.ts:299-314`) both route through `adviceSaleDecision`.

## Runtime probe (seed 1, play CLI)

| Attempt | Result |
|---|---|
| `sell_spot` with `signalRef: signal:forged` (day 1, evening) | `NOT_FOUND`, `rawCode: UNKNOWN_ID` |
| `sell_spot` with the real ref before delivery | `NOT_FOUND`, `rawCode: UNKNOWN_ID` |
| `get_advice` with the real ref on delivery day (day 3) | `OK`, value 454.54, band 170.5 |
| `sell_spot` with the real ref, fresh | signal gate passed, then `INVALID_SALE` (no corn inventory) |
| `get_advice` on expiry day (day 5) | `OK` (inclusive) |
| `get_advice` on day 6 | `STALE_ADVICE` |

## Result

PASS. Forged and stale references are rejected with specific, stable codes before any
cash, inventory or ledger change; the window boundary matches the documented inclusive
semantics.
