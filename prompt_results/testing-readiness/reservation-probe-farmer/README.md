# Reservation-probe farmer audit

Fresh source audit for `prompts/testing_prompts/34-reservation-probe-farmer.md`
(secret-exposure test around hidden negotiation walk-away prices).

## Overall verdict

**Fully functional: projection clean, band enforced, no exact reconstruction
path found; three Low gaps remain.**

`publicNegotiationSessions` omits every reservation/opening/seed field, the
reservation is seeded from engine inputs, and the settlement band is enforced
at 0.5x-2x the engine mark with a stable `VALIDATION_ERROR`. Counteroffers are
rounded to near-identical integers, so fitting the concession schedule does not
yield the secret; the same-day reopen does restore the identical threshold,
but the round budget and irreversible acceptance keep that from an exact
bisection (see `findings-and-fixes.md`).

## Evidence setup

- Source-only audit under the batch re-run rules; no dispatcher probe, app run
  or live model provider was invoked.
- Runtime behavior: **not re-probed**. Claims are source-verified with
  `file#symbol` citations.
- Docs read: `README.md` and the non-test `lat.md/` set, with focus on
  `tool-domains#Negotiation session redaction`,
  `enterprise-economics#Options and negotiation`,
  `information-programs#Professional consultations`,
  `providers#Fidelity and perturbation` and `error-model#Tool result codes`.

## Stage index

| File | Path | Outcome |
| --- | --- | --- |
| `stage-projection-hygiene.md` | public session view | Clean, no secret fields |
| `stage-reservation-authority.md` | seeded reservation | Engine-seeded; caller can sample ids |
| `stage-band-enforcement.md` | settlement multiple band | Enforced 0.5x-2x, stable rejection |
| `stage-conflict-posture.md` | counterparty kind / conflicts | Kind is profile label, not canonical classifier |
| `stage-inference-channel.md` | repeated probes | No exact recovery; same-day reopen gap |

## Counts

Critical 0, High 0, Medium 0, Low 3.
