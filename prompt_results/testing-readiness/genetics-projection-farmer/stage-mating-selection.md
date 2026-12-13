# Stage: `selectMatings` and the `get_genetics` surface

Design intent: `lat.md/livestock-systems.md#Genetics and breeding` says `selectMatings` is
advisory, ranks candidates by weighted EPD, and rejects dams under a year old or below condition
2.5.

## Source chain (source-verified)

- `src/farmbench/engine/livestock-genetics.ts#selectMatings` filters `role === 'sire'`/`'dam'`
  with matching species, computes `expectedProgeny`, rejects calving ease below the goal minimum,
  inbreeding at/above `DEFAULT_MAX_INBREEDING_PCT` (6.25), and dams with `ageDays < 365` or
  `conditionScore < 2.5`; sorts accepted first, then selection index, then ids; slices to
  `maxPairs`.
- Live consumer: `src/farmbench/tools/livestock/registry-livestock-depth.ts#matingRecommendations`
  from the `genetics`/`mating_plan` action, and `#getGeneticsStatus` from the read-only
  `get_genetics` tool (`advanced-systems.ts` line 2693).
- Candidates come from `src/farmbench/engine/livestock-genetics.ts#ledgerBreedingCandidates`,
  which reads only the persisted genetics ledger; caller `sires`/`dams` arrays become
  `hypotheticalSires`/`hypotheticalDams` and are never read by `selectMatings`.
- Caller-supplied `epds` are deliberately discarded: EPDs come from the catalog reference animal
  (`registry-livestock-depth.ts#parseBreedingCandidates`).
- `getGeneticsStatus` also accepts `cullRate`/`mortalityRate`/`growthRate` (bounded 0..1) and
  forwards them to `replacementTargetForHerd`, returning `replacementRate`,
  `replacementTargetHead` and `replacementDue`. The tool is read-only: it returns `state`
  unchanged.

## Observed state changes

None. `get_genetics` and `genetics` return `{ state, code: 'OK', data }` without touching herds,
inventory, ledger or NAV.

## Rejection codes

- `UNKNOWN_ID` when the named herd does not exist.
- `VALIDATION_ERROR` with field/min/max/default for a bad replacement-rate assumption.
- `VALIDATION_ERROR` "genetics requires sire and dam candidates" when the ledger yields no
  mating pairs (the message implies caller candidates would help, but they are ignored - F3).

## Inbreeding resolution defect (source-verified)

`selectMatings` resolves the pair coefficient as
`sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair(...) ?? inbreedingCoefficient(...)`.
If either candidate carries its own `inbreedingPct`, the pair-level coefficient (the actual
sire x dam relationship) is never computed, and the first non-null individual value wins. Today
ledger candidates do not set `inbreedingPct`, so the live path uses `inbreedingForPair`; the bug
is latent for any future/caller candidate that does.

## Verdict

- Recommendations are advisory and cannot change herd composition: **PASS**.
- Pair-inbreeding resolution: **FINDING** F2.
- Misleading empty-result message and unlabelled caller assumptions: **FINDING** F3.
