# Path: program conflicts

Scope: whether stacked enrolment is rejected as `PROGRAM_CONFLICT` where
documented. Docs: `lat.md/information-programs.md#Programs`,
`lat.md/marketing-channels.md#Ecosystem markets`.

## Conflict matrix

`programStackingConflict`
(`src/farmbench/engine/programs.ts:78-104`):

- identical ids conflict (`:79`),
- ARC vs PLC on the same crop conflict (`:80-88`),
- normalized bases equal conflict (`:89-91`),
- explicit pairs conflict: `eqip:crp`, `arc:plc`, `crp:arc`, `crp:plc`
  (`:92-104`).

`programApproved` additionally requires eligible, funded and non-conflicting
(`:29-35`).

## Enforcement points

- `enroll_crp` (`src/farmbench/tools/registry/leases.ts:2216-2234`): filters
  non-program application markers, then rejects with `PROGRAM_CONFLICT`
  carrying `conflictsWith` when a stack conflict exists.
- EQIP pre-approval (`src/farmbench/tools/registry/programs.ts:1479-1485`):
  `PROGRAM_CONFLICT` when `programStackingAllowed` fails; a persisted
  `crp_planting` violation is a separate `CONSERVATION_NONCOMPLIANCE`
  (`:1468-1478`).
- Ecosystem enrollment
  (`src/farmbench/tools/registry/programs.ts:1585-1601`) uses
  `ecosystemStackingConflict`
  (`src/farmbench/engine/ecosystem-markets.ts:288-299`), which only compares
  ecosystem records on the same field-year.

## Assessment

- CRP vs ARC/PLC/EQIP: enforced, matching the documented matrix.
- Two CRP parcels: also conflict (`normalizeProgramId` reduces `crp:<parcel>` to
  `crp`); the unit test pins this as intended
  (`tests/unit/v6-finance-lease-insurance.test.ts:176`), so it is a design
  choice (one CRP contract at a time), not a defect.
- CRP vs ecosystem credits: no conflict check in either direction. The
  documented conflict set does not name this pair, so this is a policy gap
  rather than a broken contract; see `findings-and-fixes.md` F4.

Runtime behaviour not re-probed.
