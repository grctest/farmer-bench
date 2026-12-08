# Verification - 15 mycotoxin-phi-downgrade

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe; no bash used)

## What was verified (source-verified)

- PHI detection and grade override: `crop-completion-harvest.ts:642-666`, `:1337`.
- `phiViolated` persisted only in `harvestReport`: `:1386`; read at `harvest.ts:1010`.
- Zoned harvest literal `false`: `crop-zones.ts:1087`.
- Mycotoxin risk formula and threshold: `drying.ts:918-962`, `:1063`.
- Risk reaches sale grade: `markets-tool-sell-spot.ts:571-603`; `drying.ts:970`.
- Grade haircut to cash: `market-sale-paths.ts:562`; `markets.ts:950-979`.
- Traceability gates livestock/finished goods: `registry-livestock-sales.ts:650-665`;
  `food-safety.ts:414`; `w3-read-tools.ts:465`.
- Traceability is advisory for grain by design: `food-safety.ts:373-380`.
- Residue test exposure, fine and rejection: `food-safety.ts:178-198`;
  `markets.ts:963`; `registry-livestock-sales.ts:689-739`.

## What could not be verified

- The seeded 365-day realized cost of a PHI breach vs a compliant harvest.
- Whether the inspection lottery ever samples grain PHI (no such path found in
  the grain sale handlers).

## Queries used (grep tool, not rg CLI)

- `phiViolated`
- `residueTestAcrossLots|withPersistedResidueResults|finishedGoodSaleBlock|residueTestOutcome`
- `maltingBarleyQuality|barleyProteinPctFromNitrogen|...` (shared scan)
- `settledLotPriceCents`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source (no runtime probe, no lat CLI):

- PHI breach: `crop-completion-harvest.ts:642-666` sets `phiViolated`,
  `:1337` forces `sample`, `:1386` persists it in `harvestReport`, and
  `:1611-1636` calls `recordViolation({ kind: 'spray_label' })`. This
  **invalidates F15-1** ("no recordViolation is called"); `'phi'` is not a
  `ViolationKind` (`compliance.ts:788-813`).
- Zoned harvest: `harvestZone` throws `ZONE_PHI_BLOCKED`
  (`crop-zones.ts:1028-1032`) using `isZonePhiBlocked` (`:730-745`); the
  literal `false` at `:1087` is post-PHI by construction. F15-2 downgraded
  Medium -> Low; zone PHI is written at `crop-zone-commit.ts:752-777`.
- Mycotoxin readouts still differ: sale (`markets-tool-sell-spot.ts:573-582`,
  profile, no DON, bin temperature), observation (`observe-views.ts:809-814`,
  DON, 20 C, no profile), storage (`drying.ts:1369`, neither, default 25 C).
- `phiViolated` source reference: `crop-completion-harvest.ts:645`; absent
  from `crop-completion.ts`.
- New: residue fine is skipped when `cashCents < fineCents` with no payable
  (`registry-livestock-sales.ts:727-757`).

What could not be re-verified: the seeded 365-day realized cost of a PHI
breach vs a compliant harvest, and whether a field-level spray on a zoned field
mirrors PHI into zones (runtime/state-dependent).

Queries used (grep/read tools only): `phiViolated`, `recordViolation`,
`ViolationKind`, `applyZonePhi`, `mycotoxinRiskIndex`, `residueTestOutcome`,
`grainGradeAfterDrying`, `settlementTicketForLot`.

Enhancement-pass evidence classes: source-verified (all material claims);
committed-artifact 0; runtime-probed 0; historical 0; needs-runtime
(seeded-year PHI cost).
