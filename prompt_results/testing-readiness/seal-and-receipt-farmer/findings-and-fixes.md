# Findings and fixes

Ranked by severity. Every finding is source-verified against the current
checkout; none is runtime-probed.

## F-39-1 (Medium) - movement append can exceed the 256-row invariant

- Severity: Medium
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]]
  (livestock-movements.ts:161-177);
  [[src/farmbench/engine/state/invariants-livestock.ts#assertLivestock]]
  (invariants-livestock.ts:153-156).
- Why: after `rows.slice(-HERD_MOVEMENT_CAP)`, a missing earliest purchase is
  prepended and the array is sliced to `-(HERD_MOVEMENT_CAP + 1)`, i.e. 257
  rows. The invariant rejects `movements.length > 256` with a `TypeError` at
  the next validated tick, so a herd whose earliest purchase has rolled out of
  the window fails the run on its next movement.
- Exact fix: keep exactly 256 rows - when prepending the purchase, drop the
  oldest non-purchase row (`[earliestPurchase, ...movements.slice(1)].slice(-256)`)
  or raise the invariant to `HERD_MOVEMENT_CAP + 1` with a matching read cap.
  Prefer the first so the published cap stays true.
- Positive regression: appending after 300 movements keeps `movements.length
  === 256`, contains the earliest purchase and passes `assertLivestock`.
- Negative regression: a herd with fewer than 256 rows is unchanged and the
  purchase-proof retention test still passes.

## F-39-2 (Low) - movement and certificate ids can be reused after rollover

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]]
  (`nextMovementId`, livestock-movements.ts:64-72), certificate id
  (`movementCertificateId`, :105-121); documented in
  [[lat.md/livestock-systems.md#Movement, processing, and reportables]].
- Why: both high-water marks are `max` over the retained rows only. Once old
  rows are dropped, the next id repeats a number that an archived movement or
  certificate already used, breaking id-based audit joins.
- Exact fix: persist a `movementHighWater` and `certificateHighWater` on the
  herd seam and use `nextSequenceAfter`-style allocation (already in
  [[src/farmbench/core/ids.ts#nextSequenceAfter]]), or include the absolute
  year/day in the id so the window cannot recycle it.
- Positive regression: after the cap rolls, the next certificate id is greater
  than every previously issued id recorded in a test fixture.

## F-39-3 (Low) - the seal helper trusts a caller-provided content hash

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/season/manifests.ts#sealManifestContentHashes]]
  (manifests.ts:108-121).
- Why: `hash: manifest.contentHash ?? attemptContentHash(manifest)` seals the
  declared hash when present. A direct caller can change a scored field and
  keep the old `contentHash`, producing the same `archiveSeal`. Readers
  recompute (manifests.ts:273) and `writeSeasonManifest` normalizes
  (manifests.ts:186-211), so the gap is confined to direct callers of the
  helper.
- Exact fix: always call `attemptContentHash(manifest)` inside the seal and
  drop the `??` shortcut (or reject a manifest whose declared hash differs).
- Positive regression: a manifest with a stale `contentHash` produces a
  different seal after a scored-field edit.

## F-39-4 (Low) - `baseSeed` is a seed field outside the hygiene denylist

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/runner/results.ts#stripPrivateArtifactFields]]
  (`PRIVATE_ARTIFACT_KEYS`, results.ts:740-750); `baseSeed` writers at
  season/attempt.ts:223, :290; publication seed collection at
  runner/results.ts:1379-1416; seed-free call at season/reports.ts:628.
- Why: `baseSeed` carries the real seed, and publication code treats it as a
  secret, but the stripper's denylist does not include it. Artifacts checked
  without an explicit seed list - `writeSeasonReport` - would not catch it.
- Exact fix: add `baseSeed` (and any other seed-bearing alias) to
  `PRIVATE_ARTIFACT_KEYS`, or make the denylist an allowlist of publishable
  keys and always pass the seed list to `assertPublicArtifactDisclosesNoSeed`.
- Positive regression: an artifact containing `baseSeed` is rejected by
  `assertPublicArtifactDisclosesNoSeed` even with an empty seed list.

## Notes (not findings)

- `verifyRunBundle` proves internal consistency, not authenticity; the season
  `archiveSeal` (which binds `archiveDigest`) is the external anchor.
- Elevator settlement replay is refused before pricing and the cash posting is
  reconciled against the ticket.
