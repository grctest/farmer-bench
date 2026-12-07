# Findings and fixes

Ranked by severity. Each entry gives the evidence class, file/symbol, why it
matters, an exact fix, and a positive/negative regression scenario.

---

## F17-1 (High) — `verified:true` self-clears a forced-treatment honey residue flag

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`
  (lines 977-997); caller `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`
  (lines 323-334)
- **Why:** `clearApiaryResidueViolation(state, colonyId, verified)` clears
  `colony.chemicalResidueViolation` whenever the caller passes `verified === true`
  or `honeyKg <= 0`. `verified` is a caller boolean with no persisted re-sample
  artifact behind it, so an agent can wipe a forced-treatment residue flag by
  assertion. The sale gate `apiarySaleBlocked` then no longer sees a residue
  violation (an active withdrawal clock is still enforced independently). The
  design intent in `compliance-trade.md#Food safety` is a *verified re-sample*,
  not a self-declared one.
- **Exact fix:** require state evidence for the re-sample. Either (a) accept a
  persisted residue-test record (a `ResidueTestResult` on the colony or a
  `sampleId` that resolves to a stored, passed lab result) instead of a boolean,
  or (b) drop the `verified` branch entirely and allow clearance only after
  disposal (`honeyKg <= 0`), leaving a re-sample to the normal `run_residue_test`
  path that persists a result. Keep the return shape `{ state, cleared }`.
- **Positive regression:** a colony with a forced-treatment flag and
  `honeyKg > 0`, no persisted re-sample, is *not* cleared; `apiarySaleBlocked`
  stays true and the sale returns `HONEY_RESIDUE_VIOLATION`.
- **Negative regression:** a colony whose honey was disposed (`honeyKg <= 0`) or
  which carries a persisted passed re-sample *is* cleared, and a clean colony
  sale is unaffected.

---

## F17-2 (Medium) — Refuge is not a required condition of the IP premium

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`
  (lines 1246-1254) and `SPECIALTY_PROGRAMME_TERMS` (lines 684-1039)
- **Why:** `refugeRequired` is true only when a programme lists `refuge_record`
  or the record already carries refuge acres. No specialty programme lists
  `refuge_record`, and `deriveIdentityRecord` only copies refuge from the seed
  lot's identity (`markets-specialty.ts:307,349-358`). A lot with zero refuge
  data therefore passes the refuge gate, so the IP premium does not depend on
  the 20% refuge obligation. `REFUGE_REQUIRED_PCT` is consulted at seed ordering
  (`input-market.ts:1305`), which is advisory to the order, not the sale.
- **Exact fix:** add `refuge_record` to the `documents` of the insect-protected
  programmes (`ip_corn` at minimum) in `SPECIALTY_PROGRAMME_TERMS`, so
  `has('refuge_record')` forces `refugeComplianceMet(refugeAcres, refugeTotalAcres)`
  to be evaluated and fail closed when the acres are absent. Alternatively,
  populate `refugeAcres`/`refugeTotalAcres` in `deriveIdentityRecord` from
  persisted field refuge data for every IP programme.
- **Positive regression:** an `ip_corn` lot with no refuge record fails
  `IDENTITY_GATES_FAILED` with `failed: ['refuge']` and `settlementCents: 0`.
- **Negative regression:** an `ip_corn` lot with refuge acres ≥ 20% of the field
  passes the refuge gate and still settles the premium when other gates are met.

---

## F17-3 (Low) — `allMet` folds a string field into a boolean AND

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`
  (lines 1257-1266)
- **Why:** `gates` includes `cleanoutEvidence: 'met' | 'short' | 'no_evidence'`,
  and `allMet` is `Object.values(gates).every(Boolean)`. Every non-empty string is
  truthy, so `cleanoutEvidence` never fails `allMet` on its own. The separate
  boolean `cleanout` gate currently covers the same condition, so there is no
  live behavioural gap, but the aggregate is misleading and would silently stop
  enforcing cleanout if `cleanout` were ever relaxed.
- **Exact fix:** compute `allMet` from the boolean gates only, e.g.
  `const { cleanoutEvidence, ...booleanGates } = gates;`
  `const allMet = Object.values(booleanGates).every(Boolean) && cleanoutEvidence === 'met';`
- **Positive regression:** a record with `cleanoutEvidence: 'no_evidence'`
  yields `allMet: false` even if `cleanout` is manually forced true in a unit test.
- **Negative regression:** a fully conforming record still yields `allMet: true`.

---

## F17-4 (Low) — Residue-lab withdrawal probe skips the processed-lot lineage chain

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#sourceHerdIdsOf`
  (lines 38-45) vs `src/farmbench/engine/food-safety.ts#lotSourceHerdIds`
  (lines 102-129)
- **Why:** `sourceHerdIdsOf` reads only `lot.origin?.herdId` and `lot.sourceHerdId`,
  while the authoritative `lotSourceHerdIds` walks `processedFromLotId` up to 8
  hops. `matchingWithdrawalActive` returns `false` for a `processed_*` product
  when no source herd id is given (`food-safety.ts:87-89`), so a processed lot
  whose herd is reachable only through the processed-from chain would be screened
  with no withdrawal risk.
- **Exact fix:** use `lotSourceHerdIds(lot, state.inventory)` in `runResidueTest`
  instead of the local `sourceHerdIdsOf` helper.
- **Positive regression:** a processed lot chained to a herd in withdrawal is
  screened with `withdrawalActive: true` and risks a residue failure.
- **Negative regression:** an unprocessed lot with a direct `sourceHerdId` is
  unchanged.
