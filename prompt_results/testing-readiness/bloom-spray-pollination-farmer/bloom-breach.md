# Path: bloom-spray breach

Scope: whether a spray during bloom is recorded as a breach and changes the
payable. Docs: `lat.md/compliance-trade.md#Application label checks`,
`lat.md/marketing-channels.md#Specialty contracts`.

## Detection

`contractBloomSpray` (`src/farmbench/engine/apiary-gates.ts:144-175`):

- scans spray work orders on the contract field with
  `effectData.kind === 'spray_field'` (`:153-160`),
- accepts `active` or `complete` orders (`:161-163`),
- dates the pass by `lastProgressTick ?? createdTick` (`:164-165`) and requires
  it inside the contract's year/day window (`:166-170`).

The comment claims an undelivered pass is not a breach (`:139-142`), but an
`active` order with no progress falls back to `createdTick`, so a planned but
unapplied spray still counts. That is conservative (over-records), recorded as
F4 in `findings-and-fixes.md`.

## Settlement use

In `createApiarySystem` (`src/farmbench/engine/bees.ts:1665-1830`):

- `sprayEvidence` is read only when a target field resolves
  (`:1700-1713`),
- `bloomSprayBreach = sprayEvidence.bloomSpray && targetFieldId !== undefined`
  (`:1714-1715`),
- `bloomSpray = bloomSprayBreach && floweringFieldIds.has(targetFieldId)`
  (`:1716-1719`),
- `fallout = beekeeperFallout({ hivesAdjacent: true, bloomSpray, coordinated })`
  (`:1723-1727`),
- `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage *
  settlementRiskFactor` (`:1745-1749`),
- settlement is `feeCentsPerHive * fulfilledColonies * feeFactor` when any
  colony is delivered, otherwise the booking share (`:1762-1771`),
- the breach is persisted as `bloomSpray`/`sprayOrderId` and described in
  `deliveryBasis` (`:1795-1802`, `:1823-1827`).

## Findings

- F2: in the booking-only branch the dock share is not applied -
  `feeFactor` is unused and `beekeeperFeeDockShare` is forced to `0`
  (`bees.ts:1820-1822`). A breach with zero delivered colonies pays exactly the
  same 25% as a clean booking.
- F3: even with deliveries, the dock only applies when the field is flowering
  at the settlement Night (`:1716-1719`). `contractBloomSpray` is a historical
  window check, but `floweringFieldIds` is point-in-time, so a spray during an
  earlier bloom is not docked if settlement happens after bloom.

Runtime behaviour not re-probed.
