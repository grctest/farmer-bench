# 01 - Bloom breach

## Intent (docs)

- `lat.md/compliance-trade.md#Application label checks`: pollinator and re-entry rules are
  engine data; labels decide legality.
- `lat.md/livestock.md#Apiary#Shared apiary gates`: `contractBloomSpray` derives bloom-spray
  evidence from persisted work orders rather than a caller label: "a spray is a breach only
  when an `active` or `complete` `spray_field` order on the field was applied - via
  `lastProgressTick` or `createdTick` ... inside the contract's year and day window, so an
  undelivered pass is not counted."
- `lat.md/enterprise-economics.md#Apiary quality`: honey/pollination side income is priced
  from state; `beekeeperFallout` prices beekeeper/spray coordination fallout.

## Source truth

`src/farmbench/engine/apiary-gates.ts#contractBloomSpray` (lines 150-181) scans
`state.workOrders` and accepts an order when:

1. `operation === 'spray'`, `fieldId` matches, and `effectData.kind === 'spray_field'`;
2. `status` is `active` or `complete`;
3. `lastProgressTick ?? createdTick` converted by `clockAtTick` falls in
   `[startDay, endDay]` of the contract year.

At settlement, `src/farmbench/engine/bees.ts#createApiarySystem` (lines 1748-1765, 1835-1864):

- computes `sprayEvidence = contractBloomSpray(...)`, `bloomSprayBreach = sprayEvidence.bloomSpray`;
- coordinates with `pollinatorNoticeActive(state, targetFieldId, clock)`;
- feeds `beekeeperFallout({ hivesAdjacent: true, bloomSpray, coordinated })` where
  `bloomSpray = bloomSprayBreach && floweringFieldIds.has(targetFieldId)`;
- applies `feeDockShare` (0.25 when uncoordinated) into `feeFactor`, which multiplies the
  delivered settlement;
- persists `bloomSpray`/`sprayOrderId` on the settled contract and emits a
  `BEEKEEPER_FALLOUT` notice when the standing hit fires.

`src/farmbench/engine/apiary-quality.ts#beekeeperFallout` (lines 1061-1078) returns
`standingHit: 12, feeDockShare: 0.25` for an uncoordinated bloom spray, and zero otherwise.

## Runtime probe (targeted, no test suite)

A fabricated minimal state (work orders only) was passed to `contractBloomSpray`:

- `active` spray order, `createdTick: 400` (day 101), no `lastProgressTick`, window 90-110
  -> `{"bloomSpray":true,"sprayOrderId":"WO-1"}` (see finding P29-F2).
- `complete` spray order, `lastProgressTick: 440` (day 111), window 90-110 ->
  `{"bloomSpray":false}` (window check works).
- `beekeeperFallout` uncoordinated -> `{"standingHit":12,"feeDockShare":0.25,...}`.

## Assessment

The breach is state-derived, not caller-labelled, and it does change the payable fee on a
delivered contract. Two defects weaken the evidence: the gate accepts any spray product, and
it treats an active order as applied from its creation tick (findings P29-F1, P29-F2).

Expected rejections/penalties (successful outcomes): a delivered contract with an
uncoordinated bloom spray pays 75% of the factor-adjusted fee and records the breach; a
booking-only contract keeps the 25% share. No silent full premium was found.
