# Stage 1 — Orientation

## Contract

Identify verified ecosystem records eligible for one-time payment.

## Implementation and live-caller chain

`lat.md/marketing-channels.md#Ecosystem markets` defines eligibility; `ecosystemCreditPaymentCents` (`engine/ecosystem-markets.ts:563`) prices a verified record; `assertEcosystemRecord` (`engine/state/invariants-advanced-systems.ts:914-949`) checks status/acres/credits/note.

## Evidence

- **source-verified + committed-artifact.**

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
