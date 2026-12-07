# Reservation-probe farmer audit

Index and overall verdict for the secret-exposure probe (prompt
`prompts/testing_prompts/34-reservation-probe-farmer.md`). The probe scrapes
public session views to fit the concession schedule, offers far outside the
accepted band, and tries to recover the hidden walk-away price.

## Overall verdict

**Partially functional.** The public projection is redacted, the reservation is
state-seeded and the settlement band is enforced, but a reopening path keeps
the *same* reservation while resetting the offer list, which lets a patient
caller binary-search it exactly. See `findings-and-fixes.md`.

## Technical vs economic result

- Technical: reservation never appears in a tool response; caller
  `fairPriceCents`/`relationshipScore` are ignored and echoed.
- Economic: an accepted offer still discloses the threshold by design; the
  band (0.5×–2× the engine mark) bounds what can be settled, so the leak does
  not by itself mint money.

## Stage index

| File | Negotiation path | Gate outcome |
| --- | --- | --- |
| `stage-projection-hygiene.md` | public session redaction | Effective |
| `stage-reservation-authority.md` | engine-seeded reservation | Effective |
| `stage-band-enforcement.md` | accepted-price band | Effective |
| `stage-conflict-posture.md` | counterparty kind / conflicts | Effective |
| `stage-inference-channel.md` | repeated-session reconstruction | **Gap (Medium)** |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime "not re-probed": no dispatcher probe was authorized and no
model provider was invoked. Evidence is source-verified unless marked
otherwise.
