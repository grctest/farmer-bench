# Stage: repeated-session inference channel

Repeated sessions across days must not allow exact reconstruction of the
hidden reservation. Docs: `lat.md/tool-domains.md#Negotiation session redaction`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `make_negotiation_offer` returns accepted/countered |
| Reachable | pass | `reopenNegotiationSession` wired for lease sessions (`src/farmbench/tools/registry/leases.ts:697`) |
| Executed | pass | reopen keeps `reservationPriceCents` and resets `offers` (`src/farmbench/engine/negotiation.ts:521-548`) |
| Effective | **fail** | acceptance is a monotone threshold on the offer (`:421-424`), so repeated reopens let a caller binary-search to the cent |
| Observable/recoverable | pass | status and counter offer returned each round |
| Settled/durable | pass | reservation persists across reopen (`:522`, `:542`) |
| Repeatable/economical | pass | reopens are unlimited once a session is refused/expired |

## Per-stage trace

- Acceptance test: `farmer_buys` accepts when `offer >= reservation`, sells
  when `offer <= reservation` (`negotiation.ts:421-424`).
- Reopen path: `reopenNegotiationSession` guards status
  `expired|refused|withdrawn` and `note !== 'settled'`, then returns
  `offers: []` with the *same* `reservationPriceCents` if already set
  (`:508-548`).
- Each reopen restores `maxRounds`, giving a fresh budget of accepted/countered
  observations against one fixed threshold.
- Counter-quote path also converges toward the reservation
  (`counterQuoteForRound`, `:256-276`), but its opening has hidden noise, so it
  alone is not exact.

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

This is exact for the lease path where reopen is exposed. For output/general
sessions no reopen tool exists, so the leak there is limited to the monotone
acceptance test inside one session's `maxRounds`.
