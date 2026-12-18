# Stage 4 — Caller marks

Question: does `deriveIdentityRecord` rebuild identity from state, ignoring caller-supplied
flags?

## What works

- **source-verified** `markets-specialty.ts#deriveIdentityRecord` (`:254-360`) reads only
  persisted state: work orders, sprayer-hygiene cleanout records, bin-prep stamps, field/lot
  identity, the seed lot's purity/trait/refuge fields and the clock. It takes no caller
  arguments other than the lot and programme id.
- **source-verified** At settlement the engine price is `settledPricing.priceCentsPerUnit`
  (`:1266-1318`) and the IP premium is `specialtyProgrammePremiumCentsPerBu` (`:1354-1358`);
  `priceCentsPerUnit` is echoed in `ignoredArgs` when supplied (`:1319-1321`).
- **runtime-probed** `--seed 1`: `settle_specialty_contract` with
  `priceCentsPerUnit: 99999, passedSpec: true, cleanoutHoursLogged: 99,
  isolationDistanceM: 100, offTypePct: 0.01` returned `VALIDATION_ERROR` with
  `{"issues":[{"path":"","message":"must NOT have additional properties"}],
  "ignoredArgs":["priceCentsPerUnit"]}`. The caller identity marks are rejected at the
  boundary; the price mark is echoed as ignored. The handler's echo branches for
  `passedSpec`/`ipPremiumCentsPerBu`/`cleanoutHoursLogged`/`isolationDistanceM`/`offTypePct`
  (`:1360-1374`) are therefore unreachable under the default dispatch schema.
- **runtime-probed** The malting branch refuses a caller `malting` flag as authority: it is
  echoed (`:1322-1329`), and the branch is selected only by a persisted
  `contract.programmeId === 'malting_barley'` (`:1410-1411`).
- **source-verified** Caller `contaminated: true` can only *downgrade* the grade
  (`contaminationDowngrade`, `:1259-1262`), and an excessive caller discount is clamped to
  40¢/bu (`clampSpecialtyDiscountCents`, `:1336-1342`) - neither can raise payable cash.

## What is broken or missing for an agent

- **source-verified (Medium)** Three gate inputs are caller-typed rather than state-measured:
  - `record_isolation` accepts any finite `distanceM` and writes it as measured isolation
    (`markets-specialty.ts#record_isolation` `:691-757`); `deriveIdentityRecord` reads it at
    `:295-297`. Typing `50` satisfies the 50 m gate.
  - `engine/input-market.ts#refugeOrderGate` (`:1253-1333`) uses caller-attested refuge acres
    when no persisted identity exists (`useAttestation = !persistedIdentity`, `:1268-1275`)
    and reports `persistedViaAttestation: true` (`:1320`), despite
    `lat.md/tools.md` describing the gate as checking the persisted seam.
  - `tenderCleanoutVerified` is a caller boolean that bypasses the `TENDER_CLEANOUT_REQUIRED`
    refusal at planting (`tools/registry-work-order-planting.ts:1248-1253`, gate at `:1296`),
    and is then persisted as effect data.
- **source-verified (Low)** `varietyApproved` defaults to `true`
  (`markets-specialty.ts:323`), and `floristVarietyRecordMet` only rejects an explicit
  `false` (`specialty-contracts.ts:1121-1129`); `deriveIdentityRecord` also accepts the seed
  product id as the "named variety" (`:306-308`), so the florist variety gate is effectively
  always met once any seed chain exists.
- **source-verified (Low)** On the gate-passing IP path the accepted caller `discountCents`
  is not applied (`ipSettlementCents` is used instead of `amount`, `:1375-1402`) and is not
  echoed unless clamped (`:1341-1342`), so an accepted-but-ignored argument is silent.

## Fix

1. Derive isolation from field/neighbour geometry or a persisted inspection record; keep a
   caller-entered distance as a disclosure only (`record_isolation`, `:691-757`).
2. Require persisted refuge identity in `refugeOrderGate` or relabel the attestation path as
   non-evidence (`input-market.ts:1268-1275`).
3. Remove `tenderCleanoutVerified` from the gate (or make it a recorded inspection read);
   the verification path already prices `false` (`engine/verification.ts:342,511`).
4. Require a persisted approval record (not `?? true`) for the florist variety gate, and echo
   any ignored `discountCents` on the IP path.

Evidence: **source-verified** + **runtime-probed**.
