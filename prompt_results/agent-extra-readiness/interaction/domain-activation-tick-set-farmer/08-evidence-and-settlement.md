# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: `lat.md` claims; runtime-probed: none.

## What works

- A fixed-seed year can produce observable evidence of domain growth: the
  observation carries `domains` and `capabilities` every phase
  (observe.ts:4366-4367), and snapshots persist them in canonical state
  through `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.
- The invariant hub rejects contradictory domain seams at Night close
  (`assertStateInvariants` reached from `endPhase`), so a pivot that half-writes
  an enterprise fails loudly.

## What is broken or missing

- There is no single artifact that states "domains grew while system names
  stayed fixed". An auditor must diff two observations plus the system list
  (`observation.systems`, observe.ts:4368), and the capability check is
  cosmetic for `bees`/`farm` (stage 3).
- `assertDomainCapabilities` only runs at Night close in normal play
  (facade.ts:329-335), so a mid-day pivot can hold a misconfigured domain until
  the next Night, while the observation already advertises it as active.

## Fix

- Run `assertDomainCapabilities` on every phase (it is cheap relative to the
  hub) or on every tool commit, and include the post-pivot domain set plus
  system-name list in the run report so the evidence is one artifact, not a
  manual diff.
