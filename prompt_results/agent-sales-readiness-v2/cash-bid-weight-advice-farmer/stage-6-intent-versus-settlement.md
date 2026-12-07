# Stage 6 — Intent versus settlement

Gate: **Fully functional** (the prompt's "no executor" premise is false).

Does `markets.ts#place_limit_order` only record intent with no cash, and is
there a live executor that actually settles?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `place_limit_order` (`markets.ts:339-397`) |
| Handler | parks a `limit_order` scheduled item (`markets.ts:373-393`) |
| Engine mutation | appends to `state.scheduled`; `cashEffectCents: 0` |
| Scheduler/Night caller | `settleLimitOrdersNight` (`market-system.ts:443`, `1548-1717`) |
| Persisted state | scheduled `limit_order` rows |
| Observation/alert | `LIMIT_ORDER_FILLED` / `LIMIT_ORDER_EXPIRED` / rejection notices |
| Ledger/NAV settlement | fill calls `sellSpotLot` at the quote and posts cash (`market-system.ts:1659-1689`) |
| Source symbol | `src/farmbench/tools/registry/markets.ts#place_limit_order` |
| Evidence | source-verified |

## Trace

Placement is intent-only (`markets.ts:384-393`, explicitly
`fillSimulated: false`, `fillsAt: 'night_close'`, `cashEffectCents: 0`). The
executor is real: `settleLimitOrdersNight` runs in the market Night pass,
applies lien/identity/finished-good/moisture gates
(`market-system.ts:1373-1537`), fills at `quoteCents` (never the caller limit)
and settles through `sellSpotLot`, then records buyer standing
(`1659-1689`). Unfilled orders expire on their due day (`1690-1714`).

The premise "no real order executor wired" is therefore incorrect.
