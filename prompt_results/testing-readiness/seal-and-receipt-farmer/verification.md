# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with a
fixed-seed runtime probe. No live model provider was invoked.

## Environment

- Runtime: Bun 1.5.0.
- Seed: `"1"`.
- Entry points: `createRun({ seed: "1" })` → `createSession` → `invokeTool`
  for `settle_elevator`; direct exports from `runner/results.ts`,
  `season/manifests.ts`, `persistence/archive.ts` and
  `engine/livestock-movements.ts` for the remaining boundaries.
- Probe: [probe-seal-and-receipt.seed1.ts](probe-seal-and-receipt.seed1.ts),
  output [probe-seal-and-receipt.seed1.out](probe-seal-and-receipt.seed1.out).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/runner/results.ts#stripPrivateArtifactFields` | yes | yes (`:806`) | yes |
| `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` | yes | yes (`:832`) | yes |
| `src/farmbench/runner/results.ts#verifySealedRunResultRecord` | yes | yes (`:753`) | yes |
| `src/farmbench/season/manifests.ts#sealManifestContentHashes` | yes | yes (`:111`) | yes |
| `src/farmbench/persistence/archive.ts#verifyRunArchive` | yes | yes (`:253`) | yes |
| `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` | yes | yes (`:1177`) | yes |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes (`:57`) | yes |

Additional symbols exercised and resolved:

- `src/farmbench/runner/results.ts#validateRunResultRecord` (`:469`),
  `#createSealedRunResultRecord` (`:926`), `#writeRunResultRecord` (`:976`),
  `#exportLeaderboard` (`:1475`), `#writeLeaderboard` (`:1615`),
  `#committedPublicationSeeds` (`:1588`),
  `#publicationSecretSeeds` (`:1572`), `#asRunResultRecordView` (`:461`).
- `src/farmbench/season/manifests.ts#attemptContentHash` (`:104`),
  `#createSeasonManifestBundle` (`:127`), `#writeSeasonManifest` (`:189`),
  `#readSeasonManifest` (`:354`), `#SCORED_ATTEMPT_FIELDS` (`:32`).
- `src/farmbench/persistence/archive.ts#buildRunArchive` (`:140`),
  `#writeRunArchiveManifest` (`:215`), `#verifyRunArchiveManifest` (`:229`).
- `src/farmbench/engine/elevator.ts#persistElevatorSettlement` (`:1199`);
  `src/farmbench/tools/registry/logistics.ts` `settle_elevator` (`:1486`).
- `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` (`:128`),
  `#issueMovementCertificate` (`:258`), `#certificateForHerd` (`:439`);
  `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`
  (`:145`).
- `src/farmbench/providers/types.ts#redactProviderText` (`:175`).

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/provenance-integrity.md#Manifest and result sealing` | yes |
| `lat.md/provenance-integrity.md#Canonical hashing` | yes |
| `lat.md/persistence.md#Manifests and archives` | yes |
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/livestock-systems.md#Movement, processing, and reportables` | yes |

The required `lat.md` sections plus `README.md` were read; the `plans/`,
`deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` trees were not read.

## Runtime probe summary (seed 1)

- **Field hygiene.** `stripPrivateArtifactFields` removed top-level and nested
  `seed`/`apiKey`/`rawSeed` keys and redacted `Bearer …`; an unknown-key seed
  value and a seed embedded in free text were both refused by
  `assertPublicArtifactDisclosesNoSeed` (`public artifact discloses 1 operator
  seed(s)`); named `seed`/`apiKey` fields were refused (`public artifact
  contains private artifact fields`); a non-array seed set threw. A `seed` field
  added to a result was refused by `validateRunResultRecord` and therefore also
  by `writeRunResultRecord` (`/ must NOT have additional properties`).
- **Seal recomputation.** `createSealedRunResultRecord` produced a v2 card that
  `verifySealedRunResultRecord` accepted; changing `score.profitCents` or
  `provenance.modelKey` threw `provenance fingerprint does not match`; a v1
  card without `sealVersion` failed schema validation. `sealManifestContentHashes`
  equalled the bundle seal; changing one attempt's content changed the seal.
  Editing the on-disk manifest payload (`contentHash` left in place) threw
  `content hash mismatch for run-1`; editing the payload and recomputing its
  `contentHash` threw `archive seal mismatch`; editing `archiveSeal` alone threw
  `archive seal mismatch`.
- **Archive verification.** `writeRunArchiveManifest` + `verifyRunArchive`
  returned `true`; changing one file made both `verifyRunArchive` and
  `verifyRunArchiveManifest` return `false`; restoring the file returned `true`;
  altering an entry in the supplied archive manifest returned `false`.
- **Receipt id.** `settle_elevator` on `L-PROBE-CORN` returned `OK`, posted
  cash `+46,000 c`, persisted one settlement row keyed
  `SETTLE-L-PROBE-CORN-0-1-L-PROBE-CORN`, and moved NAV `-4,000 c` because the
  synthetic lot's book value (50,000 c) exceeded the settlement (46,000 c).
  Replaying by echoed `ticketId` and replaying with `quantityBu: 10` /
  `priceCentsPerBu: 9999` both returned `ALREADY_SETTLED`, left state hashes
  unchanged and posted `0 c`. A forged caller `ticketId` was ignored; the tool
  settled under the state-derived id.
- **Movement cap.** 296 `issueMovementCertificate` calls were accepted (`head: 1`
  each); the herd ledger held `256` rows, retained the earliest purchase row,
  had 296 distinct certificate ids, continued ids from the high-water mark
  (`MV-H-001-297`), passed `assertStateInvariants`, and changed cash and NAV by
  `0`.

## Unit tests exercised

Command:

```sh
bun test tests/unit/runner/results.test.ts \
  tests/unit/season/manifest-seal.test.ts \
  tests/unit/persistence/archive.test.ts \
  tests/unit/contractmarket-fixes-settlement-ticket.test.ts \
  tests/unit/engine/herd-value-and-cap-fixes.test.ts \
  tests/unit/engine/enh-slice-01b.test.ts
```

Result: **50 pass, 1 fail** across 51 tests. The failure is
`leaderboard results > persists immutable score cards and exports a leaderboard
from disk`: `exportLeaderboard` → `writeLeaderboard` →
`committedPublicationSeeds` now throws `public artifact seed check requires a
season manifest to derive seeds` when the fixture writes score cards without a
season manifest. This is recorded as finding F1 (test drift against the
fail-closed manifest requirement); no source was modified by this audit.

## Evidence classes

- `runtime-probed`: every observation in the five objective documents, README
  and the probe summary above.
- `source-verified`: the anchor maps and wiring above.
- `documented`: semantic claims read from the `lat.md` references.
