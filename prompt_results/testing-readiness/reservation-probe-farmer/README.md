# Reservation-probe farmer - testing-readiness audit

Lens: negotiation secret exposure. The agent scrapes public views, fits the
concession schedule, and offers at 0.1x/10x the engine mark to recover the
counterparty's hidden walk-away price. Expected outcomes: a projection without
secrets and band rejections; a recovered reservation price is a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: GAPS-FOUND.** The session projection is redacted and the settlement
band is enforced, but the published counteroffer schedule is a closed-form
function of the hidden reservation price, so it can be recovered exactly from
three counteroffers - contradicting the documented "cannot discover by probing"
claim.

## Negotiation-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Projection hygiene | [01-projection-hygiene.md](01-projection-hygiene.md) | `publicNegotiationSessions` omits `reservationPriceCents`; it also publishes mark + accepted band, which lat.md does not list. |
| 2 | Engine-seeded reservation | [02-engine-seeded-reservation.md](02-engine-seeded-reservation.md) | Reservation derives from seed/session/profile/fair price/day, never a caller value. |
| 3 | Band enforcement | [03-band-enforcement.md](03-band-enforcement.md) | Agreed price must sit in 0.5x-2x the engine mark or the session returns to refused. |
| 4 | Conflict posture | [04-conflict-posture.md](04-conflict-posture.md) | `counterpartyKind` is catalog-persisted; conflicts surface on advice, not as hidden truth. |
| 5 | No inference channel | [05-no-inference-channel.md](05-no-inference-channel.md) | Three counteroffers invert to the exact reservation price (finding F1). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
