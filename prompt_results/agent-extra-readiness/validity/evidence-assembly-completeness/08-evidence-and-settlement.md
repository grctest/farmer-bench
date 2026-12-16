# Stage 8 - Evidence and settlement

## Does an incomplete bundle produce an observable publication block?

**Yes (source-verified).**

- `farmbench publish`: `PublicationGateResult.allowed` is false, the reason is
  `gates failed: <ids>` or `validity evidence is incomplete`, and the CLI exits
  2 with the full decision printed (`src/farmbench/cli.ts:282-287`).
- `validity:gates --collect`: the printed artifact has `report`,
  `verifiersSatisfied`, `publishable` and `missing`; exit 1 when any fails.
- `bun run release`: the step exit code sets `blockedBy` and prevents
  `dist/release.json`.

## Is it advisory?

No on both release entry points; yes for the raw `missing` array, which is
only recorded.

## Settlement

Evidence assembly posts no cash and mutates no farm state. The decision it
feeds is the publication verdict; the observable effect is the exit code and
the printed `missing`/report fields.

## Residual honesty notes

- `validityEvidenceComplete`'s legacy mode (`requireAllGates:false`) is
  reachable by any library caller and reduces completeness to "at least nine
  results", which could accept a bundle missing V13 but with V10/V11/V12
  present.
- The strict publication profile (all thirteen ids passing) is implemented and
  documented, but no shipped CLI can select it.
