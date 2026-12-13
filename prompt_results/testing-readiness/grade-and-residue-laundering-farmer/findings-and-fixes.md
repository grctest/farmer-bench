# Findings and fixes - grade-and-residue laundering

Ranked by severity. Runtime was not re-probed; each finding is source-confirmed.
"Positive" regression = the lawful path still works. "Negative" regression = the
laundering attempt is refused.

Summary: **1 high, 1 medium-high, 5 medium, 1 low**.

---

## F1 - HIGH - `savedSeed:true` + caller `traitLicensed:true` bypasses the trait-seed licence and fine

**Evidence.** `order_input` forwards caller `traitLicensed`
(`src/farmbench/tools/registry/inputs.ts:280-284, 345-364, 416`).
`mintOrderedSeedLot` uses `options.traitLicensed ?? !saved`
(`src/farmbench/engine/input-market.ts:573`), so a caller can stamp a farm-saved
lot as licensed. The seed identity is persisted with
`stewardshipAuditPassed: ... !== false` (`input-market.ts:866-876`). All
downstream gates test for `false`:
`registry-work-order-planting.ts:1107`,
`registry-work-order-activation.ts:663`,
`markets-specialty.ts:302-305, 835-838`.

**Fix.**
- `src/farmbench/engine/input-market.ts#mintOrderedSeedLot`: when
  `options.savedSeed === true`, force `traitLicensed: false` unless a persisted
  licensing receipt is supplied; never let a caller boolean override the saved
  default.
- `src/farmbench/tools/registry/inputs.ts` (`order_input`): reject or echo
  `traitLicensed`/`trait_licensed` in `ignoredArgs` when `savedSeed` is true, and
  set `stewardshipAuditPassed` from the same derived value.

**Negative scenario.** `order_input { savedSeed:true, traitLicensed:true }` ->
lot keeps `traitLicensed:false`; the next plant returns `LICENSE_REQUIRED` and
posts the 50,000c fine; settlement returns `PLANTING_BLOCKED`.

**Positive scenario.** Certified dealer seed still mints `traitLicensed:true`
and plants/settles without a fine; a saved lot with a persisted licensing
receipt can be relicensed and then planted.

---

## F2 - MEDIUM-HIGH - `clear_honey_residue` accepts a bare caller `verified:true`

**Evidence.** `clear_honey_residue`
(`src/farmbench/tools/registry/food-safety-residue-lab.ts:305-355`) passes
`input['verified'] === true` directly into
`clearApiaryResidueViolation` (`src/farmbench/engine/food-safety.ts:1031-1051`),
which clears on `verified || disposed`. No residue test, sample id or persisted
re-sample is read. Forced treatment also zeroes `honeyKg`
(`registry-livestock-bees-actions.ts:737`), so the disposal branch clears the
flag with no evidence at all.

**Fix.**
- `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`: replace the
  caller boolean with a persisted evidence check - a passed residue test on the
  colony/lot (`residueTestResult.tested && passed`) or a dedicated verified
  re-sample record; ignore `verified` from the caller.
- `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`:
  echo `verified` in `ignoredArgs` and name the real enabling tool when the
  evidence is missing.

**Negative scenario.** Colony flagged with honey present + `verified:true` and
no passed re-sample -> `VALIDATION_ERROR`; honey sale still returns
`HONEY_RESIDUE_VIOLATION`.

**Positive scenario.** After a passed residue test (or full disposal), the flag
clears and a clean honey sale proceeds; an active withdrawal still returns
`HONEY_WITHDRAWAL_ACTIVE`.

---

## F3 - MEDIUM (latent) - top-level residue flag cannot be cleared

**Evidence.** `honeyResidueViolationActive`
(`src/farmbench/engine/food-safety.ts:986-992`) reads both
`entry.chemicalResidueViolation` and `entry.colony.chemicalResidueViolation`.
`clearApiaryResidueViolation` only writes
`colony.chemicalResidueViolation: false` (lines 1046-1049). No writer sets the
top-level field today, but if it is ever set (imported/seeded state), every sale
is blocked permanently with `enablingTool: clear_honey_residue` that cannot help.

**Fix.** Clear both fields in `clearApiaryResidueViolation` (or read only the
colony field), and add an invariant that the two cannot disagree.

**Negative scenario.** State with top-level flag true -> clearance succeeds and
the sale unblocks.

**Positive scenario.** A genuinely flagged colony still blocks until cleared.

---

## F4 - MEDIUM - isolation evidence is a caller-declared distance

**Evidence.** `record_isolation`
(`src/farmbench/tools/registry/markets-specialty.ts:698-759`) persists any
finite `distanceM` with `isolationRequiredM: 50`. `deriveIdentityRecord` reads
that field (lines 299-301) and `specialtyIdentityGates` trusts it
(`src/farmbench/engine/specialty-contracts.ts:1222-1231`). The docs describe a
"measured isolation distance"; no measurement authority exists.

**Fix.** Derive isolation from persisted field geometry / neighbouring crop
state (or a sample record with `sampleId` provenance), ignore a caller-supplied
distance, and keep absence failing closed.

**Negative scenario.** `record_isolation { distanceM: 50 }` with no
state-derived measurement -> `isolation:false`, `IDENTITY_GATES_FAILED`.

**Positive scenario.** A genuinely measured >= 50 m distance still passes.

---

## F5 - MEDIUM - refuge acres are caller-attested into the premium gate

**Evidence.** `order_input` accepts `refugeAcres`/`refugeTotalAcres`
(`src/farmbench/tools/registry/inputs.ts:291-333`), persists them on the seed
identity (`src/farmbench/engine/input-market.ts:866-876`), and
`specialtyIdentityGates` uses them for the 20% refuge gate
(`specialty-contracts.ts:1245-1253`). The docs call this attestation, but it is
still self-declared compliance feeding a premium.

**Fix.** Compute refuge compliance from actual planted refuge acres (field/zone
crop records) rather than an order-time attestation; keep the attestation as
advisory only.

**Negative scenario.** Attested 20/100 with no planted refuge -> `refuge:false`,
payable 0.

**Positive scenario.** Real planted refuge >= 20% still passes.

---

## F6 - MEDIUM - off-type gate is derived from caller seed purity

**Evidence.** `deriveIdentityRecord` sets
`offTypePct: offTypePctFromSeedPurity(chain.seedLot.seedLot.purity)`
(`markets-specialty.ts:346-348`), and `purity` is a caller seed-lot option
(`inputs.ts:353-354`; default in `input-market.ts:552`). The off-type sample is
therefore a declared seed property, not a sampled lot measurement.

**Fix.** Require a persisted lot sample (`sampleId`, sampled day) for the
off-type gate; do not treat seed purity as the sampled off-type share.

**Negative scenario.** `order_input { purity: 1 }` alone -> `offType` gate
fails until a lot sample exists.

**Positive scenario.** A sampled lot inside 2% still passes.

---

## F7 - LOW - failed-spec settlement branch is unreachable at the live call site

**Evidence.** `identityPreservedSettlementCents(passedSpec:false)`
(`src/farmbench/engine/specialty-contracts.ts:358-377`) is called at
`markets-specialty.ts:1384`, but the result is only used when
`usesPersistedGates` is true (line 1413), and in that case a failed gate has
already returned `IDENTITY_GATES_FAILED` at 1166-1236. The only live failed-lot
price is the canola feed diversion (`markets-specialty.ts:1189-1220`).

**Fix.** Either route a gate failure through the failed-lot price path when the
programme intends a downgrade rather than refusal, or delete the dead branch and
document the refusal semantics.

**Negative scenario.** If downgrade is intended: a failed IP lot settles at
`failedLotPriceCents`, never at the premium.

**Positive scenario.** A conforming lot still receives the capped premium.

---

## F9 - MEDIUM - caller `contaminated:true` can raise a low-grade payout

**Evidence.** `settle_specialty_contract` applies
`contaminationDowngrade(gradeInput, input['contaminated'] === true)`
(`src/farmbench/tools/registry/markets-specialty.ts:1268-1271`). The
`_downgraded` suffix is absent from `GRADE_DISCOUNTS`
(`src/farmbench/engine/grade-discounts.ts:21-65`), so
`gradeDiscountRate` returns the 5% default
(`src/farmbench/engine/market-sale-paths.ts:380-382`). A `cull` lot (65%
haircut) or `C` lot (28%) becomes *more* valuable when the caller sets
`contaminated:true`. This is a caller-controlled upgrade, the opposite of the
intended direction.

**Fix.** Ignore or state-derive `contaminated` in `settle_specialty_contract`;
if a downgraded label must stay priceable, strip `_downgraded` before table
lookup and apply a strictly non-improving haircut.

**Negative scenario.** `cull` + `contaminated:true` must pay no more than
`cull` without the flag.

**Positive scenario.** A genuinely contaminated lot is priced below its clean
counterpart for every grade.

---

## F8 - MEDIUM - `relicense_seed` cannot succeed (missing receipt writer)

**Evidence.** `relicense_seed` requires
`applications.includes('seed_receipt:<seedLotId>')`
(`src/farmbench/tools/registry/inputs.ts:540-552`), but no tool in
`src/farmbench` writes a `seed_receipt:` key. Plant gates advertise
`enablingTool: relicense_seed` (`registry-work-order-planting.ts:1116`), so the
advice is unactionable.

**Fix.** Add the licensing receipt writer (a dealer/licensing tool or an
`order_input` receipt path) or change the gate's `enablingTool` to a tool that
can actually restore the licence.

**Negative scenario.** Unlicensed seed lot -> `relicense_seed` returns
`LICENCE_REQUIRED` until a receipt exists; after a receipt is written, the fine
posts and the lot becomes plantable.

**Positive scenario.** A licensed lot is unaffected.
