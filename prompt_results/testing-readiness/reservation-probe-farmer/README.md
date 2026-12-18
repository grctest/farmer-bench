# Reservation-probe farmer - report index

Secret-exposure audit of negotiation: whether the public session projection omits the
hidden walk-away price, whether the reservation is engine-seeded, whether settlement
enforces the engine-mark band, and whether repeated sessions let an agent reconstruct
the secret. Re-run against the current tree; the old report was treated as a lead only.

## Verdict

- **Technical:** PASS. `publicNegotiationSessions` omits `reservationPriceCents`; the
  reservation is seeded from run seed, session id, profile, subject kind, engine fair
  price, relationship score and opened day; caller `fairPriceCents`, `reserve`,
  `bidSpreadFraction`, `relationshipScore` and (for buyers) `counterpartyId` are ignored
  and echoed; settlement enforces 0.5x-2x the engine mark.
- **Economic:** PASS with minor gaps. Counteroffers are jittered per round and only the
  latest counterparty quote is projected, so the previous "exact linear recovery" lead
  is resolved. The acceptance test still reveals the reservation to a ~2% interval by
  bisection, and relationship score rises +2 per countered round even for
  non-conceding offers.

## Findings by severity

| Id | Severity | Summary |
|---|---|---|
| RP-1 | Low | Public projection publishes `markCents`/`acceptedBand`, absent from the lat field list |
| RP-2 | Low | `relationshipScore` rises on every countered round, even non-conceding offers |
| RP-3 | Info | Acceptance oracle still narrows the reservation to ~2% |
| RP-4 | Info | Reservation is persisted in farm state (operator archives), no tool returns it |

Full detail in [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| File | Surface |
|---|---|
| [01-projection-hygiene.md](01-projection-hygiene.md) | `publicNegotiationSessions` redaction |
| [02-engine-seeded-reservation.md](02-engine-seeded-reservation.md) | `seededReservationPriceCents` authority |
| [03-band-enforcement.md](03-band-enforcement.md) | `negotiatedSalePriceWithinBand` |
| [04-conflict-posture.md](04-conflict-posture.md) | `counterpartyKind` and declared conflicts |
| [05-no-inference-channel.md](05-no-inference-channel.md) | Counterquote inference and reopen reseeding |
| [verification.md](verification.md) | Probes, commands, and what was not verified |

Docs read: all non-test `lat.md` docs plus root `README.md`; no `plans/`, `deferred/` or
`lat.md/tests/**`.
