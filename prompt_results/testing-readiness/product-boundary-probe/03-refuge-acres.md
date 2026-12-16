# Refuge acres

## What the design promises

- `lat.md/tools.md#Tool contracts and perception`: `refugeOrderGate` echoes caller-supplied `refugeAcres`/`refugeTotalAcres` as `ignoredArgs` and checks the persisted refuge seam against `REQUIRED_REFUGE_PCT` (20%), returning `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` with `order_input` as the enabling tool.
- `lat.md/marketing-channels.md#Input market read extras`: the 20% refuge share is a published obligation, not a hidden adjustment.

## What the code does (source-verified)

- `src/farmbench/engine/input-market.ts#persistedRefugeAcres` collects `specialtyIdentity` from inventory lots, scheduled items and fields, taking the largest valid `refugeAcres`/`refugeTotalAcres`.
- `#refugeOrderGate` (1254-1310): `persistedIdentity = acres or total persisted`; `useAttestation = !persistedIdentity`; when nothing is persisted it uses the caller's `attested.refugeAcres/refugeTotalAcres`, and only echoes them in `ignoredArgs` once a persisted identity exists.
- `#placeInputOrder` (600-950) runs the gate, then writes `specialtyIdentity: { approvedSkuId, refugeAcres?, refugeTotalAcres?, stewardshipAuditPassed }` onto the ordered seed lot, and the delivery scheduled item. So the attested values become the persisted seam on the first order.
- `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet(refugeAc, totalAc, requiredPct = REFUGE_REQUIRED_PCT)` rejects non-finite/negative acres and a non-positive total, and checks the share.

## Verdict

PASS WITH NOTE. There is no fabricated `refugeAcres` helper and no opportunity credit: the share is checked by one function, and once persisted the caller's numbers are ignored. But the docs' blanket "echoed as ignoredArgs" is wrong for the first order - attestation is the documented persistence path (the order's own comment says "persist refuge acres with order_input"). A future stricter policy would require refuge to come from planted fields only; today an agent can self-attest.
