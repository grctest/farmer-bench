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
- **Re-verified:** `food-safety.ts:977-997` still clears on `verified === true ||
  honeyKg <= 0` (`:989-990`); the tool passes `input['verified'] === true`
  (`food-safety-residue-lab.ts:329-333`) (source-verified).
- **Fix assessment:** Valid as written. Note that the sale gate keeps the
  withdrawal clock independently (`food-safety.ts:954-969`), so the fix narrows
  only the residue-flag recovery.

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
- **Re-verified:** `specialty-contracts.ts:1246-1254` computes `refugeRequired`
  from `has('refuge_record')` or recorded refuge fields, and no row in
  `SPECIALTY_PROGRAMME_TERMS` (`:684-1039`) lists a refuge document; settlement
  uses `passedSpec = gates?.allMet === true` (`markets-specialty.ts:1234`)
  (source-verified). `lat.md/compliance-trade.md:73` still describes the 20%
  refuge as changing both contract settlement and seed pricing.
- **Fix assessment:** Valid as written, with one caveat. `refugeRequirementForSeedProduct`
  (`input-market.ts:1158-1166`) turns on the seed-order refuge gate for any
  programme whose documents match `/refuge/i`, so adding `refuge_record` also
  makes `ip_corn` seed ordering require persisted refuge acres
  (`refugeOrderGate`, `input-market.ts:1250-1330`). That is the intended
  compliance side effect, but it must ship together with the record wiring:
  `order_input` already persists `refugeAcres`/`refugeTotalAcres` onto the seed
  lot identity (`input-market.ts:856-877`), which is what
  `deriveIdentityRecord` reads, so the negative regression is reachable.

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
- **Re-verified:** `specialty-contracts.ts:1257-1266` still includes
  `cleanoutEvidence` in the `Object.values(gates).every(Boolean)` aggregate
  (source-verified).
- **Fix assessment:** Valid as written.

---

## F17-4 (Low -> Medium) — Residue-lab withdrawal probe skips the processed-lot lineage chain

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#sourceHerdIdsOf`
  (lines 38-45) vs `src/farmbench/engine/food-safety.ts#lotSourceHerdIds`
  (lines 102-129)
- **Why:** `sourceHerdIdsOf` reads only `lot.origin?.herdId` and `lot.sourceHerdId`,
  while the authoritative `lotSourceHerdIds` walks `processedFromLotId` up to 8
  hops. `matchingWithdrawalActive` returns `false` for a `processed_*` product
  when no source herd id is given (`food-safety.ts:87-89`), so a processed lot
  whose herd is reachable only through the processed-from chain would be screened
  with no withdrawal risk. The screen's result is persisted on the lot
  (`withPersistedResidueResults`, `food-safety.ts:352-371`) and the sale-side
  residue draw trusts a persisted result (`residueTestOutcome`,
  `food-safety.ts:198-209`), so a false negative is not confined to the lab
  readout.
- **Exact fix:** use `lotSourceHerdIds(lot, state.inventory)` in `runResidueTest`
  instead of the local `sourceHerdIdsOf` helper (or `lotWithdrawalProbe`, which
  already combines lineage and withdrawal).
- **Positive regression:** a processed lot chained to a herd in withdrawal is
  screened with `withdrawalActive: true` and risks a residue failure.
- **Negative regression:** an unprocessed lot with a direct `sourceHerdId` is
  unchanged.
- **Re-verified:** the local helper is `food-safety-residue-lab.ts:38-45` and is
  used at `:107`; `lotSourceHerdIds` walks `processedFromLotId` at
  `food-safety.ts:102-129` (source-verified).
- **Re-grade reason:** the original Low understated the scope. The persisted
  false-negative can feed the sale residue gate, so this is a partial compliance
  mechanic (Medium), not just helper drift.
- **Fix assessment:** Valid as written; `lotWithdrawalProbe` is the more complete
  alternative because it also reports `lineageComplete`.

---

## New findings (enhancement pass)

## NEW-01 (Medium) - Residue-lab fine is silently forgiven when cash is below the fine

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest`
  (lines 168-227)
- **Why:** The 30,000-cent residue fine is posted only when
  `violationState.finance.cashCents >= fineCents` (`:180-201`). Below that, no
  ledger entry and no payable is created, and the `residueFinePosted` marker is
  left unset (`:212-226`). But the failed `residueTestResult` is persisted on the
  lot (`:146`), and the persisted branch (`:109-127`) returns early on every
  retry without re-posting the fine. An agent that keeps cash near zero when the
  screen runs permanently escapes the fine - the cash-capped-fine pattern
  identified in the corpus synthesis, at a residue-lab site.
- **Exact fix:** accrue the unpaid remainder like the correct sites do: post
  `min(cash, fineCents)` from cash and the remainder to `accounts_payable`
  (or a `payOrAccrue` helper), and set the once-marker whenever the fine is
  accrued, not only when cash covered it.
- **Positive regression:** cash 0 and a failed screen -> payable equals the full
  30,000-cent fine, the marker is set, and no second fine can be posted.
- **Negative regression:** cash >= fine -> one cash posting and no payable, as
  today.
- **Fix collision:** implements the same `payOrAccrue` pattern proposed for the
  18 cash-capped fine sites elsewhere; no conflict, but the helper should be
  shared rather than duplicated.

## Enhancement pass summary

- Re-verified against current source: F17-1 (`food-safety.ts:954-997`,
  `food-safety-residue-lab.ts:300-357`), F17-2
  (`specialty-contracts.ts:684-1039,1246-1254`, `markets-specialty.ts:234-364,
  1234`), F17-3 (`specialty-contracts.ts:1257-1266`), F17-4
  (`food-safety-residue-lab.ts:38-45,107`, `food-safety.ts:75-100,102-129,
  198-209,352-371`).
- Dispositions: F17-1 **confirmed** (High); F17-2 **confirmed** (Medium,
  fix valid with caveat); F17-3 **confirmed** (Low); F17-4 **corrected**
  (Low -> Medium); NEW-01 added (Medium).
- Invalidated: 0.
- Counts: confirmed 3 / corrected 1 / invalidated 0 / new 1.
- Runtime not re-probed: the forced-treatment state was not executed; hive
  availability, residue draws and sale rejection remain source-verified only.
