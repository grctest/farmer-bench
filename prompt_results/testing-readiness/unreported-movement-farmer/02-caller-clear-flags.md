# Caller clear flags are inert

Covers `lat.md/tool-domains.md#Result codes` and
`lat.md/livestock-systems#Movement, processing, and reportables` (committed-artifact)
against source (source-verified).

## The list

`IGNORED_MOVEMENT_CLEAR_FLAGS` (`src/farmbench/engine/livestock-movements.ts:86`):

`certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`,
`quarantineCleared`, `withdrawalCleared`, `withdrawalComplete`.

`ignoredMovementArgs` returns every supplied flag whose value is not `undefined` or `false`,
and that list is returned as `ignoredArgs` on both the permit and the plain movement result.
No branch in `issueMovementCertificate` reads any of them: standstill comes from
`herd.disease.quarantined` and the arrival clock; withdrawal comes from persisted treatment
records.

## Observed outcome

Passing `quarantineCleared: true` changes nothing in the state or the decision, and the
agent sees it echoed in `ignoredArgs`. This is the honest-echo contract from
`lat.md/tool-domains.md#Ignored argument policy`.
