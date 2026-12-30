# Findings and fixes

Re-derived on 2026-12-29 against the current tree for
`prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md`.
Evidence classes: `runtime-probed` (fixed seed 1, dispatcher `invokeTool`, no
model provider) and `source-verified`.

## Ranked findings

### F-01 — High — Cross-lot honey residue clearance

- **Where:** `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`
  (line 1084), the `lotResample` check.
- **Observed:** A forced-treatment residue flag on colony `B-001` (honey
  undisposed, no colony-scoped pass) was cleared with a bare
  `clear_honey_residue {verified:true}` after an unrelated clean
  `honey_extracted` lot carrying a passed `residueTestResult` existed in
  inventory (probe A3: `code:'OK', cleared:true`,
  `chemicalResidueViolation:false`).
- **Impact:** a clean lot's lab pass launders another colony's flag; once the
  withdrawal clock elapses the residue gate is gone.
- **Fix:** scope the lot-sample branch of `clearApiaryResidueViolation` to the
  colony being cleared. Reject unless the lot's provenance resolves to that
  `colonyId` (stamp `colonyId` on the lot in
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`,
  then require `lot.colonyId === colonyId` or a matching `origin.colonyId`),
  and require the sample to be dated after the violation. Prefer the
  colony-scoped `entry.chainAudit` pass row; keep the disposed-honey
  (`honeyKg <= 0`) branch.
- **Regression tests:** negative — an unrelated lot's pass must leave the flag
  true and `clear_honey_residue` must return `VALIDATION_ERROR`; positive — a
  same-colony pass or disposed honey clears it.

### F-02 — High — Refuge obligation is vacuous for every published programme

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`
  (no row lists `refuge_record`), `#specialtyIdentityGates` (line 1208) and
  `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct`
  (line 1166).
- **Observed:** probe C1 reported `identityGates.refuge:true` on a lot with no
  refuge evidence. `refugeRequirementForSeedProduct` only activates when a
  document list matches `/refuge/i`; no programme declares one, so
  `REFUGE_REQUIRED_PCT` never gates a real contract or seed order. A lot that
  meets isolation, cleanout and off-type would receive the premium while
  skipping refuge entirely.
- **Fix:** add a `refuge_record` document to the trait programmes that the
  catalogue intends to require refuge (`ip_corn`, `ip_soy`, `ip_sorghum`,
  `food_grade_dry_bean`, `sunflower_oil`, `canola_oil` as applicable), then
  derive `refugeAcres`/`refugeTotalAcres` from persisted field state in
  `deriveIdentityRecord` and make `specialtyIdentityGates` fail closed when the
  programme requires refuge but the record has no refuge fields.
- **Regression tests:** negative — a programme-required refuge with no record
  fails with `failed:['refuge']`; positive — a refuge-compliant record passes.

### F-03 — Medium — Refuge order gate trusts caller attestation

- **Where:** `src/farmbench/engine/input-market.ts#refugeOrderGate`
  (`useAttestation = !persistedIdentity`, lines 1267–1274).
- **Observed (source):** when no persisted refuge identity exists, the gate
  accepts `attested.refugeAcres` / `attested.refugeTotalAcres` supplied to
  `order_input`; `placeInputOrder` then persists that caller value onto the
  seed lot identity (lines 868–918).
- **Impact:** a caller can self-attest a compliant refuge share instead of a
  state-derived field record once a refuge-requiring programme exists
  (compounds F-02).
- **Fix:** remove the `useAttestation` fallback; require persisted field/lot
  refuge identity and return `REFUGE_REQUIRED` otherwise. If an intent-only
  attestation is kept, store it separately and do not let it satisfy
  `specialtyIdentityGates` at settlement.
- **Regression tests:** negative — `order_input` without a persisted refuge
  identity returns `REFUGE_REQUIRED` even when `refugeAcres`/`totalAcres` are
  passed; positive — persisted compliant acres pass.

### F-04 — Low — Identity failure refuses instead of downgrading

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  (`IDENTITY_GATES_FAILED` branch) vs the prompt/docs expectation of
  `contaminationDowngrade` plus `failedLotPriceCents`.
- **Observed:** probe C1 returns `IDENTITY_GATES_FAILED` with
  `settlementCents:0`; no `_downgraded` grade and no failed-lot price are
  computed. Only the canola feed diversion branch calls
  `failedLotPriceCents`.
- **Impact:** none for anti-laundering (refusal is stricter); it is a
  documentation/implementation divergence. Also `contaminationDowngrade` is
  only reachable from a caller `contaminated:true` flag, not state.
- **Fix:** either update the docs/prompt to state that identity failure is a
  hard refusal with zero settlement, or route non-conforming lots through a
  state-derived downgrade and `failedLotPriceCents`. Do not add a weaker path.
- **Regression tests:** pin the chosen behaviour (premium denied, 0 settlement
  or failed-lot price) for a nonconforming IP lot.

### F-05 — Low — Diagnostic `ipSettlementCents` can contradict settlement

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  response fields.
- **Observed (probe B2):** `ipSettlementCents:35100` alongside
  `settlementCents:39100` and `payableCents:39100` when `usesPersistedGates`
  is false.
- **Impact:** informational field can read as a second quote; the posted cash
  is correct (`amount`).
- **Fix:** omit `ipSettlementCents` or report `null` when
  `usesPersistedGates` is false, so the preview matches the posted settlement.

### F-06 — Low — `clear_honey_residue` description implies `verified` is authority

- **Where:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`
  description (line 462) and `#clearApiaryResidueViolation` comment.
- **Observed:** the description says "passing a verified re-sample
  (verified:true)", while `verified` is echoed in `ignoredArgs` and never read.
- **Fix:** describe the real requirement — disposition of contaminated honey
  or a persisted colony-scoped passing re-sample — and note that `verified` is
  ignored. No weakening.

## Findings that did not hold

- Bare `verified:true` did not clear the flag (A1); the sale stayed blocked
  with `HONEY_RESIDUE_VIOLATION` (A2).
- Caller grade and price were echoed in `ignoredArgs` and not applied (B2).
- Isolation, cleanout, approved SKU and off-type failed closed (C1).
- Saved trait seed was refused and fined 50,000 cents once (D1).
- Blocked sales were refused before any price or cash movement (E1, C1).

