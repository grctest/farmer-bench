# Stage 3 — Identity gates

Question: do `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot?

## What works

- **source-verified** The gate is a pure AND over persisted evidence:
  `specialty-contracts.ts#specialtyIdentityGates` (`:1190-1263`) checks approved seed SKU
  (via `seedSkuGateMet`), isolation distance, cleanout hours, off-type sample, refuge and
  stewardship audit. `specialtyIdentityFailures` (`:1265-1271`) names the failed gates.
- **source-verified** Cleanout is fail-closed: `cleanoutEvidenceStatus` returns
  `no_evidence` for `hoursLogged <= 0` even when the required hours are zero
  (`specialty-contracts.ts:265-277`), and `cleanoutComplete` is `met` only
  (`:280-285`). An unevidenced 0/0 log cannot pass.
- **source-verified** The settle handler recomputes identity from state and refuses with
  `IDENTITY_GATES_FAILED` before any cash moves when a persisted programme identity exists and
  a gate fails: `markets-specialty.ts#settle_specialty_contract` (`:1142-1227`), with
  `enablingTool: 'sample_lot'` and `settlementCents: 0`.
- **source-verified** The Night limit-order path applies the same gate to persisted lot
  identity, refusing unknown programmes and non-conforming lots:
  `engine/market-system.ts#limitOrderFillHandling` (`:1583-1610`).
- **source-verified** A corn_early hybrid cannot pass `ip_corn` on the seed-SKU alias alone;
  it needs an in-tolerance off-type sample (`specialty-contracts.ts:1206-1217`).
- **runtime-probed** `--seed 1`: after `sample_lot {lotId:"L-002", programmeId:"ip_corn"}` the
  gate returned
  `{"approvedSku":false,"isolation":false,"cleanout":false,"cleanoutEvidence":"no_evidence","offType":false,"refuge":true,"audit":true,"allMet":false}`
  with `failed: ["approvedSku","isolation","cleanout","offType"]`; a following
  `settle_specialty_contract {lotId:"L-002", quantity:100}` returned `IDENTITY_GATES_FAILED`
  with `settlementCents: 0`.

## What is broken or missing for an agent

- **source-verified (High)** The gates read the *live seed lot*, but planting consumes it.
  `markets-specialty.ts#deriveIdentityRecord` (`:254-360`) resolves `approvedSkuId`,
  `offTypePct`, refuge and the audit flag only from `chain.seedLot`, and
  `seedChainForLot` (`:212-252`) searches `state.inventory` for the seed lot. When a plant
  order consumes the whole seed lot, `engine/input-market.ts#consumeSeedInventoryForPlantOrder`
  drops it (`.filter((lot) => lot.quantity > 1e-9)`, `:1527`). After that, a conforming lot
  has no approved SKU, no purity-derived off-type, no refuge and a passing audit by default,
  so `IDENTITY_GATES_FAILED` is unavoidable even when `sample_lot` persisted those fields.
  The persisted `lot.specialtyIdentity` values are not read back (only `variety` and
  `isolationDistanceM` are, `:295-308`).
- **source-verified** `cornEarlyBlocked` is only enforced when the off-type sample is absent
  or out of tolerance (`:1206-1211`), so a `corn_early` lot with 0.99 purity passes `ip_corn`.
  `lat.md/marketing-channels.md` states early-corn varieties fail the corn identity gate.
- **source-verified** The audit gate passes by default when the seed lot is absent
  (`stewardshipAuditPassed: !audit.blocked`, `:298-301`, `:355`), so the saved-trait check is
  defensive only while the seed lot is in inventory.

## Fix

1. Make `deriveIdentityRecord` fall back to persisted `lot.specialtyIdentity` /
   `field.specialtyIdentity` for `approvedSkuId`, `offTypePct`, `refugeAcres/Total`,
   `stewardshipAuditPassed` and the sample id, and persist an immutable seed-identity snapshot
   on the plant order (`WorkOrderEffectData`) so consumption cannot erase it.
2. Decide the corn_early rule: if it is ineligible for `ip_corn`, drop the off-type escape
   (`specialty-contracts.ts:1206-1211`); otherwise correct `lat.md/marketing-channels.md`.
3. Keep the audit gate fail-closed when there is no seed-chain evidence (`:1250-1252`).

Evidence: **source-verified** + **runtime-probed** (stage 7).
