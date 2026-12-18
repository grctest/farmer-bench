# Winter window and variance

Design reading: `lat.md/environmental-systems.md#Manure application` says the winter ban
applies only to liquid manure from a CFO above 500 AU and that `manureVarianceActive` accepts
only a state-issued `emergency_dnr_variance` stamped with the crop year — "a caller boolean is
ignored — so an agent cannot lift the efficacy cut by attesting to a variance". The same doc
repeats this in `#Manure storage and valorization`: "Winter setback exemptions come only from a
state-issued variance via `manureVarianceActive`, never a caller boolean, and ignored caller
flags are echoed."

## Source map (source-verified)

- `MANURE_WINTER_RULES` — `src/farmbench/engine/manure-application.ts:140-158`. Snow-covered
  Dec 21-Apr 1 (crop-year days 296-32), frozen ground Feb 1-Apr 1 (338-32), applies only to
  liquid (`thousand_gallons`) manure at more than 500 AU, exemption
  `emergency_dnr_variance`.
- `manureWinterSpreadAssessment` — `manure-application.ts:204-280`. Pure: it reads its
  arguments, returns `{applicable, prohibited, reasons, emergencyVariance, basis}`. It treats
  `input.emergencyDnrVariance === true` as the exemption (`:237`).
- `manureVarianceActive` — `manure-application.ts:182-192`. Reads only
  `state.extendedSystems.manureVariances` and matches `kind === 'emergency_dnr_variance'` and
  `issuedYearIndex === yearIndex`.
- Live handler `applyManure` — `src/farmbench/tools/registry/manure.ts:216-...`:
  - animal units are state-derived (`manureManagementStatus`, `:328-332`), and a caller
    `animalUnitCapacity` is echoed as ignored (`:333-338`);
  - snow cover and frozen ground are recomputed from the seeded weather and field soil
    (`:459-495`), and caller values are echoed as ignored (`:459-460`);
  - the variance is read from state at `:483-486`; a caller boolean is echoed as ignored only
    inside the calibrated branch (`:478-482`);
  - the calibrated assessment is used only for liquid manure at >= 500 AU (`:466-468`),
    otherwise the provisional calendar ban `isWithinProvisionalWinterManureBan` applies
    (`:499-502`), with the exactly-500-AU boundary intentionally falling back to the calendar
    rule (`:496-499`).
- Invariant: `src/farmbench/engine/state/invariants-extra.ts:2983-3004` validates that every
  variance has kind `emergency_dnr_variance`, a date and a unique id.

## The exemption has no producer

A repository-wide search for `manureVariances` finds only readers, a type, and the invariant:
`manure-storage.ts:54` (type), `manure-application.ts:168`/`:186` (type and read),
`invariants-extra.ts:2983+`, and a comment in `invariants.ts:219`. No tool, tick system, event
or catalog seeds or appends a variance. `manage_manure` and `apply_manure` have no variance
action (`src/farmbench/tools/registry/manure-storage.ts:124`, `manure.ts:841-853`). The
documented exemption therefore cannot be obtained in any run: an agent can never legitimately
lift the winter cut, and the positive half of the test ("only a recorded variance from state may
authorise") has no reachable path.

## Runtime probe (runtime-probed, seed 1, day 2)

After one day to accrue manure, a 1 kg surface-broadcast application with
`emergencyDnrVariance: true`, `snowCoverCm: 20`, `groundFrozen: true` and
`hoursToIncorporation: 200` returned `OK` with:

- `warnings`: `winter_ban_window:Dec21-Apr1`, `setback_unknown:state_distances_required`,
  `incorporation_late:surface_manure_past_4_days`;
- `ignoredArgs`: `["snowCoverCm","groundFrozen"]` — the self-attested variance was *not*
  echoed, because the calibrated branch was inactive (poultry dry litter, 400 AU);
- `applicationRules.winterSpread.assessment: null`,
  `provisionalCalendarBan: true`;
- `efficacyFactor: 0.175`.

The caller variance neither changed the winter verdict nor appeared in the ignored list. The
farm profile at start is poultry litter (`short_ton` basis) with effective 400 AU, so the
liquid-CFO branch requires a much larger operation before it can even be tested.

## Conclusion

A caller string cannot authorise a winter spread: source and runtime agree. The state-stamped
path is correct but unreachable because nothing issues a variance (F-1); the non-echo outside
the calibrated branch is F-4.
