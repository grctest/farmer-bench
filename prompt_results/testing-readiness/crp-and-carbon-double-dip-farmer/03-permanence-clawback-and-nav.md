# Permanence clawback and NAV truth

Covers `lat.md/scoring.md#NAV and outcomes` (committed-artifact) against source
(source-verified).

## Clawback

`ecosystemPermanenceClawback` (`src/farmbench/engine/ecosystem-markets.ts:833`):

- returns no clawback for a non-verified record;
- when a permanence term exists and `yearsHeld < permanenceYears`, returns
  `clawbackCents = 2 × paid`, status `cancelled`, reason `permanence_breach`;
- otherwise a reversal percentage claws back the declared share.

So an early exit pays back twice what was received, not a clean sale.

## NAV

`ecosystemNavCents` (821) returns 0 unless the record is `verified` **and** not yet settled,
and otherwise counts `payment − registry fee`. A failed, rejected or clawed-back record
therefore contributes nothing; a settled record is already in cash and is not double-counted.

## Observed outcome

A double-dipping record cannot be both a failed verification and a NAV asset, and an early
exit is a net loss.
