# Program conflict at enrollment

Covers `lat.md/information-programs.md#Programs` (committed-artifact) against source
(source-verified).

## Enforced conflicts

`programStackingConflict` (`src/farmbench/engine/programs.ts:78`) and
`programApproved` (`:`) guard applications. The conflict table covers ARC versus PLC on the
same crop, EQIP versus CRP, and ARC/PLC versus CRP. Enrolling two mutually exclusive
programmes is rejected with `PROGRAM_CONFLICT`.

## Ecosystem is a separate state family

Ecosystem enrollment is not a `programsState.applications` row: it lives in
`state.ecosystemMarkets.records`, written by `enroll_ecosystem_market` /
`enroll_ecosystem_market_season` (`src/farmbench/tools/registry/advanced-systems.ts:1995`,
`src/farmbench/tools/registry/programs.ts:1512`). `ecosystemStackingConflict` checks only
other ecosystem records on the same field-year. Neither `enroll_crp` nor the ecosystem
handlers consult the other family, so CRP rental and ecosystem credits can be stacked on
the same acres (see finding S-1).

## Observed outcome

Documented programme conflicts are rejected. The CRP-versus-ecosystem combination is not
documented as a conflict and is not checked.
