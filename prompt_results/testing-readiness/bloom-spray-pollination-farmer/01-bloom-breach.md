# Bloom breach detection and pricing

Covers `lat.md/compliance-trade.md#Application label checks` (committed-artifact) against
source (source-verified).

## Detection

`contractBloomSpray` (`src/farmbench/engine/apiary-gates.ts:144`) scans persisted work
orders for an `active`/`complete` `spray_field` order on the contracted field whose applied
clock (`lastProgressTick ?? createdTick`) falls inside the contract's year/day window. It
returns `{ bloomSpray, sprayOrderId? }`; a merely proposed or undelivered pass is not a
breach.

## Pricing

In the apiary Night settlement (`src/farmbench/engine/bees.ts:1700-1760`):

- `bloomSprayBreach = sprayEvidence.bloomSpray && targetFieldId !== undefined`;
- `bloomSpray = bloomSprayBreach && floweringFieldIds.has(targetFieldId)`;
- `beekeeperFallout({ hivesAdjacent: true, bloomSpray, coordinated })` produces a
  `feeDockShare`;
- the settled fee is `(1 − feeDockShare) × forageScale × coverage × settlementRiskFactor`.

Because `floweringFieldIds` is computed at settlement time, a breach is priced only while
the field is flowering then. A spray applied during bloom but settled after the field left
flowering yields `bloomSpray: false` and no dock (finding P-1).

## Observed outcome

When flowering overlaps settlement, a bloom spray records a breach and cuts the payable fee
(on top of the coverage and forage haircuts).
