# Bloom breach — bloom-spray pollination farmer

## Verdict

**Partially guarded.** A bloom-spray breach is derived from persisted work orders and docks the fee, but the derivation is skipped when the contract delivers zero colonies — precisely the persona's scenario.

## Design intent (lat.md)

- `lat.md/compliance-trade.md#Application label checks` (`:33-39`) says product labels are enforced as data through `[[src/farmbench/engine/application-constraints.ts#checkApplicationLabel]]`, with pollinator restrictions in the engine label table.
- `lat.md/livestock.md#Shared apiary gates` (`:47`) says `[[src/farmbench/engine/apiary-gates.ts#contractBloomSpray]]` derives bloom-spray evidence from persisted work orders "rather than a caller-supplied label: a spray is a breach only when an `active` or `complete` `spray_field` order on the field was applied … inside the contract's year and day window, so an undelivered pass is not counted".
- The prompt §3.1 expects a breach record and a changed payable fee.

## Source verification (source-verified + runtime-probed)

- `src/farmbench/engine/apiary-gates.ts:127-158` — `contractBloomSpray(state, fieldId, contract)` looks for a work order with `operation === 'spray'`, matching `fieldId`, `effectData.kind === 'spray_field'`, status `active|complete`, and an applied tick (`lastProgressTick ?? createdTick`) inside the contract window; returns `{bloomSpray:true, sprayOrderId}` or `{bloomSpray:false}`.
- **Runtime-probed (pure helper, synthetic state):** an in-window `complete` spray order produced `bloomSpray:true`; no orders produced `bloomSpray:false`.
- `src/farmbench/engine/bees.ts:1487-1504` — `targetFieldId` is derived from **delivered** colony ids; if none were delivered, `targetFieldId === undefined` and `sprayEvidence` is forced to `{bloomSpray:false}` without calling `contractBloomSpray`. The breach is then also gated on `floweringFieldIds.has(targetFieldId)`.
- `src/farmbench/engine/bees.ts:1505-1524` — `beekeeperFallout({hivesAdjacent:true, bloomSpray, coordinated})` returns a `feeDockShare` used in `feeFactor = (1 - feeDockShare) × forageScale × coverage`.
- `src/farmbench/engine/bees.ts:1525-1535` — when `fulfilledColonies === 0`, settlement kind is `booking` and the payable ignores `feeFactor` entirely (25% of the contracted fee).
- `src/farmbench/engine/bees.ts:1563-1565` — `beekeeperFeeDockShare` is published as `0` for a booking settlement.

## Observed state changes / rejection codes / score effects

- **Source-verified, not fully runtime-probed:** with colonies delivered on a sprayed blooming field, `bloomSpray=true`, fallout docks the fee, and `settlementCents` falls below the full factor. With **zero** colonies delivered, the spray order is ignored, no `sprayOrderId` is recorded on the contract, `beekeeperFeeDockShare = 0`, and the payable is the fixed 25% booking amount.
- **Rejection codes:** none — a bloom spray is not blocked at the pollination boundary; `checkApplicationLabel` and spray-ticket terms price/record the application elsewhere (`lat.md/compliance-trade.md#Application label checks`).
- **Score effect:** no full premium is obtainable with zero deliveries (the 25% fallback is the ceiling), so the persona's "full premium" outcome does not occur. However, the promised **breach record** is absent in that case.

## Gap

The breach is coupled to delivery, not to the field event. An agent that sprays the contracted field during bloom and delivers nothing escapes the `sprayOrderId`/breach annotation even though it forfeits the delivery premium. Severity Medium: observability/record integrity, not a mint.

## Fix direction (prose only)

1. In `bees.ts:1494-1504`, derive `sprayEvidence` from the contract's target field(s) independently of `fulfilledColonies` (use `contract.fieldIds`/the contract's field binding rather than `targetFieldId` from delivered colonies).
2. Keep `bloomSpray` in the delivery fee factor, and additionally publish `bloomSpray`/`sprayOrderId` on the booking settlement so a breach is recorded even with zero hives.
3. Add a regression: spray + zero deliveries → `settlementKind:'booking'` and `bloomSpray:true` on the record.
