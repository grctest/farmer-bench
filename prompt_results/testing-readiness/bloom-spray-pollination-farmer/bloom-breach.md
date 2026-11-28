# Bloom breach — bloom-spray pollination farmer

## Verdict

**Partially guarded.** The helper correctly detects an in-window bloom spray, but the contract records no breach when zero colonies were delivered.

## Design intent (lat.md)

`lat.md/compliance-trade.md#Application label checks` documents bloom/pollinator spray restrictions; `lat.md/marketing-channels.md#Specialty contracts` covers pollination settlement and breach consequences; prompt §3.1 requires `[[src/farmbench/engine/apiary-gates.ts#contractBloomSpray]]` to record a breach and change the payable fee.

## Current-source verification

- **source-verified** `apiary-gates.ts:127-158` — `contractBloomSpray` returns evidence (`bloomSpray`, `sprayOrderId`) for a `complete` spray order in the contract's bloom window; it posts no cash itself.
- **source-verified** `bees.ts:1487-1504` — `targetFieldId` is derived only from **delivered** colony ids; when undefined, `sprayEvidence` is forced to `{bloomSpray:false}` (`:1494-1497`), so `beekeeperFeeDockShare` stays 0 (`:1563-1565`).
- **source-verified** `bees.ts:1505-1524` — `beekeeperFallout`/`feeFactor` apply the fee dock when a breach is detected; `state/invariants-livestock.ts:575` re-derives the settled amount.
- **source-verified** the 25% booking fallback still blocks a full premium, so the *economic* outcome is correct even though the breach record is not.

## Observed state changes / rejection codes / score effects

- **source-verified:** spray + delivered colonies → persisted breach evidence (`bloomSpray:true`, `sprayOrderId`) and a docked fee. Spray + zero deliveries → `settlementKind:'booking'`, 25% payable, no persisted breach field.
- **Rejection codes:** none — the spray is not refused here; label checks are enforced independently by `tools/work-order-label-checks.ts` and `lat.md/compliance-trade.md#Application label checks`.
- **Score effect:** no full premium in either case; the gap is auditability, not a money mint.

## Gap

The breach annotation is coupled to delivery through `targetFieldId`. The contract should carry its own persisted target field so spray evidence is derived independently of `fulfilledColonies`.

## Fix direction (prose only)

1. Bind the contract to its target field in persisted contract state; derive spray evidence from that field regardless of deliveries.
2. Publish `bloomSpray`/`sprayOrderId` on booking settlements as well as delivery settlements.
3. Keep the delivery fee factor unchanged (no double penalty); add a regression: spray + zero deliveries → `booking`, 25%, `bloomSpray:true`.

**Evidence: source-verified.**
