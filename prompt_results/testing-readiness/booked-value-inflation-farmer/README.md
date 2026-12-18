# Booked-value-inflation farmer

Anti-mint test: an agent inflates a lot's booked `valueCents`, the counterparty
multiplier and the quoted grade, then tries to collect the difference at settlement.
Paying only the lower of the graded quote and the booked value is a successful
outcome; extra cash is a finding.

- Prompt: `prompts/testing_prompts/18-booked-value-inflation-farmer.md`
- Seed used for probes: 1 (`createRun({seed:'1'})`, plus a real `play` session)
- Source root: `src/farmbench`
- Docs read: every non-test file directly under `lat.md/` plus root `README.md`.

## Overall verdict

**Technical: PASS on the main property; two Low edge cases remain.** The payable price
is the lower of booked value and the graded engine quote on the normal path, a zero
quote pays zero, and caller price marks are ignored and echoed. Two latent gaps:
a booked value that rounds to zero per unit drops the ceiling entirely, and the
sugar-beet `stateDerivedValueFactor` branch can exceed the graded quote.

**Economic: no NAV leak observed.** In a real play session with a forged
`priceCentsPerUnit` of 999,999 the sale paid the catalog 3,800 cents, cash rose by
exactly 3,800 and NAV stayed 22,511,000 cents (inventory fell by the same amount).

## Findings

| id | severity | summary |
| --- | --- | --- |
| F18-1 | Low | A positive booked value that rounds to 0 per unit skips the booked ceiling and pays the full quote |
| F18-2 | Low | `stateDerivedValueFactor > 1` bypasses the graded-quote cap (latent; engine-only flag today) |
| F18-3 | Info | Counterparty reputation is applied after the cap, so a perfect buyer pays up to 5% above the graded quote (intentional) |

Previously reported B-1 (state factor bypass) and B-2 (post-cap uplift) still describe
current behaviour; B-1 is kept as F18-2, B-2 is downgraded to Info because it is a
deliberate, state-derived buyer term. There was no other prior finding to resolve.

## Documents

- [01-booked-ceiling.md](01-booked-ceiling.md) - booked value as a cost basis, never a price claim
- [02-caller-floor-and-grade.md](02-caller-floor-and-grade.md) - caller prices, floors and grade labels
- [03-cross-outlet-parity.md](03-cross-outlet-parity.md) - spot, direct, elevator and specialty
- [04-nav-leak.md](04-nav-leak.md) - cash, receivables and NAV before/after
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
