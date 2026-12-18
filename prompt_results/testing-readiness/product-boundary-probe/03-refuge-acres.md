# 03 - Refuge acres

Requirement: no `refugeAcres` helper may be fabricated to earn an opportunity credit; planted-refuge acres stay advisory unless persisted through the documented seam (`lat.md/tools.md`, `lat.md/design-decisions.md#Evidence over claims`).

## Source (source-verified)

`src/farmbench/engine/input-market.ts`:

- `refugeOrderGate` (1253-1333) is the fail-closed gate. It resolves the signed requirement from `refugeRequirementForSeedProduct` (1167-1206), which only fires for a signed specialty contract whose documents mention refuge.
- `persistedRefugeAcres` (1208-1246) reads the largest refuge acreage from persisted lot, scheduled-delivery and field `specialtyIdentity` records.
- `useAttestation = !persistedIdentity` (1271). When nothing is persisted, `acres`/`total` come from the **caller-supplied** `attested` values (1272-1275). A compliant result then returns `persistedViaAttestation: true` (1320).
- On the order path, `order_input` writes the supplied values into the lot's `specialtyIdentity` (`src/farmbench/engine/input-market.ts`, 869-874; tool arguments parsed in `src/farmbench/tools/registry/inputs.ts`, 291-332). Later orders see them as persisted and echo caller values in `ignoredArgs` (1276-1283).

## Doc parity (source-verified)

`lat.md/tools.md` line 53 states that `refugeOrderGate` "echoes caller-supplied `refugeAcres`/`refugeTotalAcres` as `ignoredArgs` and checks the persisted refuge seam against `REQUIRED_REFUGE_PCT` (20%)". That is true only once an identity exists. On the first order the caller's numbers are used and persisted, so an agent can self-attest 20% refuge without any planted refuge. The runtime play probe was not driven here because the gate needs a signed specialty contract (a targeted probe would require building that contract state); the behavior is established directly by the source branch.

`refugeComplianceMet` still validates the numbers (`acres >= 0`, `total > 0`, share >= 20%); invalid values return `REFUGE_REQUIRED` with reason and enabling tool `order_input` (1291-1307), and a shortfall returns `REFUGE_SHORTFALL` (1323-1332). There is no silent success with an invented acreage, but attestation is a compliance seam the docs say is closed.

See finding F1.
