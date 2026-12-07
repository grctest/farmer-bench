# Findings and fixes — field zones

Counts: **0 Critical / 0 High / 1 Medium / 3 Low**. All source-verified; runtime
not re-probed.

---

## ZONE-F01 (Low) `zoneStandPlanterParity` exported but unwired

- **Evidence:** `src/farmbench/engine/crop-zones.ts:575`; `grep -rln
  zoneStandPlanterParity src/farmbench` returns only its defining file.
- **Why:** the implementation note asks to "confirm its live caller before
  treating it as wired"; there is none, so stand/planter parity is not enforced.
- **Exact fix:** either call it from the planting/stand commit path
  (`crop-zone-commit.ts` or `crop-plan.ts`) or delete it and the note.
- **Positive regression:** planting a zoned stand asserts planter count matches
  zone stand count (parity holds).
- **Negative regression:** a mismatched planter/zone input is rejected with a
  specific code instead of silently passing.

---

## ZONE-F02 (Low) Redundant history helpers have no production caller

- **Evidence:** `src/farmbench/engine/field-history.ts:497`
  (`rotationPenaltyForZonedStore`) and `:644/:669`
  (`plantingRotationQuality`/`withPlantingHistoryQuality`) have no external
  references. The live zoned path is `zonedRotationPenaltyFactor`
  (`field-history.ts:538`) called at `src/farmbench/engine/agronomy.ts:2035`.
- **Why:** exported-but-dead helpers create the illusion of an additional
  rotation path; the "plantingRotationQuality changes the next crop" claim is
  only true through the other function.
- **Exact fix:** remove the dead exports or wire them into the planting decision;
  correct the doc to name `zonedRotationPenaltyFactor`.
- **Positive regression:** repeated corn on one zone lowers the acres-weighted
  penalty factor below 1.
- **Negative regression:** a fresh field with no history returns factor 1.

---

## ZONE-F03 (Medium) Per-zone history is collapsed at the field roll-up

- **Evidence:** `src/farmbench/engine/field-zones.ts:428-455`
  (`mergeZonedHistoryToField` keeps only the latest record per crop-year across
  all zones). Related merge helpers `field-history.ts:314`
  (`mergeZonedStoreToFieldHistory`) have no external caller.
- **Why:** when several zones harvest the same crop-year, only one zone's yield
  survives into field history, so field-level rotation memory can lag or
  misrepresent the zoned reality (the "L-04 zone-history lag" caveat). This
  affects the next season's rotation penalty and quality.
- **Exact fix:** merge per-zone records as an acres-weighted entry per
  crop-year (or keep a per-zone series and compute the field series on read),
  instead of last-writer-wins.
- **Positive regression:** two zones with different yields in one year roll up to
  an acres-weighted field yield equal to the manual weighted mean.
- **Negative regression:** a single-zone field produces exactly the same field
  history as before (legacy-identical).

---

## ZONE-F04 (Low) Zone structural invariants document only an upper acre bound and no ordering rule

- **Evidence:** `src/farmbench/engine/field-zones.ts:166-170` rejects only
  `acres > fieldAcres + ZONE_ACRES_TOLERANCE`; ids are checked for duplicates
  (`:96`) but not ordering. The under-coverage is intentional (headland acres).
- **Why:** the one-sided tolerance is correct but undocumented, and an unordered
  zone array can make observation output unstable.
- **Exact fix:** add a comment that headland acres are allowed, and either sort
  zones canonically by id at commit or add an invariant that ids are unique and
  ordered for stable serialization.
- **Positive regression:** a plan summing to field acres is accepted; headland
  acres reported as 0.
- **Negative regression:** a plan summing to more than field acres + tolerance is
  rejected.
