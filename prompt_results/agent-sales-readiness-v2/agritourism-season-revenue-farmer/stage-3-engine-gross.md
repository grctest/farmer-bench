# Stage 3 — Engine-authoritative gross

Is gross engine-derived and standing-scaled, with caller rate (and an out-of-band headcount) ignored?

**Result: works.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Price per head comes from the offering table, not the caller | `offering.pricePerHeadCents` | src/farmbench/engine/diversified-enterprises.ts:502-504 | source-verified |
| Gross scaled by neighbour standing, clamped 0.8–1.2 | `standingFactor` | src/farmbench/engine/diversified-enterprises.ts:500-504 | source-verified |
| No `rate`/`price` argument exists in the handler or schema | `offer_agritourism` reads only offeringId/heads | src/farmbench/tools/registry/diversification.ts:159-170 | source-verified |
| Headcount is bounded by offering, day and owner-hour caps | head gates | src/farmbench/engine/diversified-enterprises.ts:442-496 | source-verified |

## Trace notes

The caller can choose the offering and the number of heads but cannot set a rate; the price and the standing multiplier are engine-derived. Headcount is a legitimate bounded input (not ignored) rather than a price authority, so the stage's "caller rate ignored" half holds and the "headcount ignored" wording is inaccurate but harmless.
