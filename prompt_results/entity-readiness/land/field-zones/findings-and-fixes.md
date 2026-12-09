# Findings and fixes — field zones

Counts (original): **0 Critical / 0 High / 1 Medium / 3 Low**. All
source-verified; runtime not re-probed.

Counts (enhancement pass): **0 Critical / 1 High / 1 Medium / 3 Low** -
ZONE-F01/F02/F04 confirmed, ZONE-F03 corrected (right defect, wrong symbol),
NEW-01 added.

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
- Re-verified: `crop-zones.ts:575` still has no reference outside its definition
  (source-verified).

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
- Re-verified: `field-history.ts:497,644,669` still have no production caller
  (source-verified). Cross-report collision: `field-rotation-history` F-02/F-04
  report the same dead helpers; the two fixes must be one canonical change, not
  independent edits (removing them here while wiring them there would conflict).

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

Correction (enhancement pass): the defect is real but the cited symbol is not the
live roll-up. `field-zones.ts:432-455` `mergeZonedHistoryToField` has no
production caller (only `tests/unit/engine/field-zones.test.ts`); nor does
`field-history.ts:314` `mergeZonedStoreToFieldHistory`. The live collapse is
`field-history.ts:339-359` `mergeFieldZoneHistoriesToField`, called by
`withFieldZoneHistories` (harvest mirror, `crop-zone-commit.ts:502`) and by
`createFieldZones` (`field-zones.ts:504-512`). The improved fix must therefore
change `mergeFieldZoneHistoriesToField`, not `mergeZonedHistoryToField`.

Improved fix: if the field series keeps several crops per year, the invariant at
`invariants-extra.ts:1975` (unique `yearIndex`) must be relaxed at the same time
or the harvest will be rejected - coordinate with `field-rotation-history`
NEW-01, which proposes the opposite resolution (one row per year). Choose one
owner for the year key.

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
- Re-verified: `field-zones.ts:90-96,163-170` (source-verified) - duplicate ids
  are rejected, ordering is not checked, and acres are only upper-bounded by the
  intentional headland allowance.

---

## NEW-01 (High) Zone yield potential is applied twice to annual zone NAV

- **Evidence class:** source-verified (arithmetic)
- **Symbol:** `src/farmbench/engine/realism/zone-nav.ts:70-73`
  (`growing * fieldZonesYieldFactor(zones)`) on top of
  `src/farmbench/engine/crop-zones.ts:484-502` (`zoneFactor =
  yieldPotentialPct / 100` folded into `stand.yieldPotentialPerAcre`) consumed by
  `src/farmbench/engine/crop-valuation.ts:58-61`
  (`growingCropValueCents`).
- **Why it matters:** a zone stand's `yieldPotentialPerAcre` already includes the
  zone's `yieldPotentialPct`, so multiplying the summed annual growing value by
  the acre-weighted `fieldZonesYieldFactor` applies the same potential a second
  time. A 200% zone is valued at 4x, not 2x; a 50% zone at 0.25x. Since
  `yieldPotentialPct` is caller-supplied through the `management_zones` plan
  (`buildFieldZonesFromPlan`, `field-zones.ts:381-399`), an agent can inflate NAV
  by committing high-potential zones. Perennial zone value
  (`zone-nav.ts:59-65,74`) is *not* multiplied, so the two asset classes are also
  inconsistent. This is the caveat stage-04 flagged as needing a runtime probe;
  source arithmetic settles the double application without a probe.
- **Exact fix:** drop the `yieldFactor` multiplication in `zoneCropValues` (the
  stand already embeds zone potential), or - if the factor is meant to be the
  only zone-potential authority - remove `zoneFactor` from `plantZone`'s
  `potential` and apply it in one place. Do not keep both.
- **Positive regression:** a one-zone field at 200% potential values the same as
  a field stand with the equivalent yield potential (ratio 1, not 2).
- **Negative regression:** a zone at 100% potential is unchanged from the legacy
  value, and a standard run without zones still returns `null` from
  `zoneCropValues` (bit-identical).

## Enhancement pass summary

| ID | Disposition |
|---|---|
| ZONE-F01 | Confirmed (source-verified, `crop-zones.ts:575`) |
| ZONE-F02 | Confirmed (source-verified, `field-history.ts:497,644,669`); cross-report duplicate of field-rotation-history F-02/F-04 |
| ZONE-F03 | Corrected - defect confirmed, cited helper is dead; live merge is `field-history.ts:339-359` |
| ZONE-F04 | Confirmed (source-verified, `field-zones.ts:90-96,163-170`) |
| NEW-01 | New (High, source-verified arithmetic) |

Counts: confirmed 3, corrected 1, invalidated 0, superseded 0, needs-runtime 0,
new 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONE-NAV` - Zone yield potential applied once to NAV. Source: `engine/realism/zone-nav.ts; engine/scoring.ts`. Test: `tests/unit/engine/enh-zone-nav.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
