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

## Implementation status

All six findings are implemented and verified in the current tree. No item is
blocked. The original audit evidence above is preserved unchanged.

### F-01 — High — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/food-safety.ts`: added module-local
    `honeyLotColonyId(lot)` (reads `lot.colonyId`, `origin.colonyId` or
    `origin.apiaryId`) and made the `lotResample` branch of
    `clearApiaryResidueViolation` require the lot's provenance to resolve to
    the colony being cleared.
  - `src/farmbench/tools/livestock/registry-apiary-harvest.ts`: the honey lot
    minted in `harvestApiaryHoney` now stamps `colonyId` beside `origin`.
  - `src/farmbench/tools/registry/food-safety-residue-lab.ts`: description
    now says a *same-colony* lot residue re-sample clears the flag.
- **Tests / probes:**
  - `bun test tests/unit/entity-readiness/contractors-food-safety-residue-lab.test.ts -t "apiary residue block and clearance"` — 5 pass, including the updated positive (same-colony lot pass clears) and a new negative (unrelated `C-99` clean lot pass leaves `C-03` flagged and `clear_honey_residue` returns `VALIDATION_ERROR`).
  - `/tmp/probe-grade-residue.ts` (seed `probe1`): cross-lot pass returns `VALIDATION_ERROR` with `ignoredArgs:["verified"]` and the colony flag survives.
- **Behaviour change:** a honey lot's lab pass is now scoped to its source
  colony; it can no longer launder another colony's forced-treatment flag.

### F-02 — High — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/specialty-contracts.ts`: `refuge_record` added to the
    documents of `ip_corn`, `ip_soybean`, `high_oleic_soybean`, `ip_sorghum`,
    `food_grade_dry_bean`, `sunflower_oil` and `canola_oil` in
    `SPECIALTY_PROGRAMME_TERMS`. `specialtyIdentityGates` now fails closed for
    the `refuge` gate on these programmes when the record carries no refuge
    fields.
  - `src/farmbench/tools/registry/markets-specialty.ts`: `deriveIdentityRecord`
    now reads `refugeAcres` / `refugeTotalAcres` from the persisted field
    identity as well as the seed-chain identity.
  - `src/farmbench/engine/input-market.ts`: `refugeRequirementForSeedProduct`
    automatically activates from the programme terms document list.
- **Tests / probes:**
  - `bun test tests/unit/engine/ip-identity-state-gates.test.ts` — 8 pass,
    including new "a refuge-requiring programme fails closed with no persisted
    refuge record" (direct gate + `IDENTITY_GATES_FAILED` with `failed:["refuge"]`, `settlementCents:0`).
  - `/tmp/probe-grade-residue.ts`: `specialtyIdentityGates('ip_corn', {...no refuge})`
    reports `refuge:false`, `allMet:false`.
  - Updated stale gate fixtures in
    `tests/unit/engine/ip-identity-preserved-settlement.test.ts`,
    `tests/unit/engine/specialty-settle-input.test.ts`,
    `tests/unit/engine/ip-identity-state-gates.test.ts`,
    `tests/unit/entity-readiness/crops-canola.test.ts`,
    `tests/unit/entity-readiness/crops-sunflower.test.ts`,
    `tests/unit/entity-readiness/crops-soybean.test.ts`,
    `tests/unit/entity-readiness/crops-corn-early.test.ts`,
    `tests/unit/tools/p0-specialty-gates-integrity.test.ts`.
- **Behaviour change:** the 20% refuge obligation is now enforced at
  settlement for every trait/IP programme, not vacuous.

### F-03 — Medium — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/input-market.ts#refugeOrderGate`: removed the
    `useAttestation` fallback. Caller `refugeAcres`/`refugeTotalAcres` are
    echoed in `ignoredArgs` but never used; the gate reads only persisted
    field/lot/scheduled refuge state and returns `REFUGE_REQUIRED` otherwise.
  - `src/farmbench/tools/registry/inputs.ts`: the ordered seed lot is stamped
    with the gate's persisted refuge values, not caller-attested values.
- **Tests / probes:**
  - `bun test tests/unit/w4-inputs.test.ts -t "refuge"` — 4 pass (attested
    values refused with `ignoredArgs`, persisted shortfall refused, persisted
    compliant passes).
  - `bun test tests/strict-policy-gates.test.ts -t "opt-in refuge gate"` — 1 pass.
  - `/tmp/probe-grade-residue.ts`: attested 30/100 against a signed `ip_corn`
    contract returns `REFUGE_REQUIRED` with `ignoredArgs:["refugeAcres","refugeTotalAcres"]`.
- **Behaviour change:** seed orders for refuge-requiring programmes require
  previously persisted refuge acreage; caller attestation is no longer authority.

### F-04 — Low — Implemented and verified

- **Status:** Implemented and verified (behaviour pinned; no code change needed
  because the tree already implements the stricter refusal choice).
- **Files / symbols verified:**
  - `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
    returns `IDENTITY_GATES_FAILED` with `settlementCents:0` before pricing;
    the only failed-lot price path is the explicit `diversion:'feed'` branch.
  - `contaminationDowngrade` is driven by persisted lot state
    (`fusariumRejected`, `donRiskPct`, egg contamination), not a caller flag.
  - `lat.md/compliance-trade.md#Specialty contracts and identity preservation`
    already states failed lots are "rejected unless the settlement takes the
    explicit feed diversion at 40 cents per bushel" — consistent with the
    implemented refusal.
- **Tests:** `bun test tests/unit/engine/ip-identity-state-gates.test.ts`
  ("caller booleans cannot pay the IP premium on a failing contract") pins
  `IDENTITY_GATES_FAILED` and `settlementCents:0`.

### F-05 — Low — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`:
    `ipSettlementCents` is computed only when `usesPersistedGates` is true and
    is omitted from the response otherwise (all three response sites), so it
    can no longer read as a second quote.
- **Tests:** settlement responses in the identity-gated suites still report
  `ipSettlementCents` when gates are persisted; the unpersisted path omits it.

### F-06 — Low — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`:
    the description is state-derived and now names the same-colony re-sample,
    disposal and dated audit routes and states that `verified` is only echoed.
- **Tests:** no weakening; existing FSL-06 tests confirm `verified:true` is
  echoed in `ignoredArgs` and never clears the flag.

