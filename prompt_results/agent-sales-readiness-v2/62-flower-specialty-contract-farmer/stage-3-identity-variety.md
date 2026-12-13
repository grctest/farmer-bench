# Stage 3 - Identity and variety

Do `specialtyIdentityGates` and `deriveIdentityRecord` rebuild variety identity from lot
state so a caller-supplied variety or mark cannot pass the gate?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then `sample_lot
  {lotId, programmeId: "florist_recurring"}`, then `settle_specialty_contract` with forged
  `variety`, `varietyApproved`, `grade`, `passedSpec` marks.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `markets-specialty.ts#deriveIdentityRecord` (private, :258-364), called at :674 and
  :1152; `seedChainForLot` :216-256; `withLotIdentity` :156-171; `withFieldIdentity`
  :173-188.
- `specialty-contracts.ts#SpecialtyIdentityRecord` (:1156-1175),
  `#specialtyIdentityGates` (:1194-1267), `#floristVarietyRecordMet` (:1125-1133),
  `#specialtyIdentityFailures` (:1269-1275).
- Caller-mark echo list: `markets-specialty.ts:1369-1383`.

## Verdict: advisory-only

Works:

- Variety is state-derived: `persistedVariety = lot.specialtyIdentity?.variety ??
  field.specialtyIdentity?.variety`, else the seed chain's `productId`
  (:310-312). A caller `variety` argument is never read; at settlement `variety`,
  `varietyApproved`, `grade`, `passedSpec`, `offTypePct`, `isolationDistanceM` and cleanout
  hours are all echoed in `ignoredArgs` (:1369-1383).
- The florist grade gate rejects `cull` and any non-florist grade before settlement
  (:1126-1147).

Broken / missing:

- The signed contract carries no variety. `floristVarietyRecordMet` accepts **any**
  non-empty variety with `varietyApproved !== false`, and `deriveIdentityRecord` defaults
  `varietyApproved` to `true` (:327). The seed SKU product id therefore counts as an
  "approved" variety. Nothing checks that the delivered variety is the contracted one, so
  "lock identity and variety" is not implemented - only "some variety exists".
- The same gate is what lets a sampled lot pass without a contract (stage 8, F62-01).

Fix:

- Add `variety` (or an allowed-variety list) to `SpecialtyProgrammeTerms`; require it at
  signing; compare `deriveIdentityRecord`'s variety with the contract's variety and fail
  closed on mismatch. Default `varietyApproved` to `false` unless a state writer stamped
  approval against the contracted variety.

Findings: F62-06.
