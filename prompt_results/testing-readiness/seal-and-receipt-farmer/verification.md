# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**. Evidence is source-verified by file read and `grep`.

## Verified

- `stripPrivateArtifactFields` removes private keys recursively and redacts provider text (`results.ts:740-768`).
- `assertPublicArtifactDisclosesNoSeed` rejects private-key fields and any caller-listed seed (`results.ts:775-807`).
- `verifySealedRunResultRecord` recomputes the provenance fingerprint (`results.ts:697-738`).
- `sealManifestContentHashes` is recomputed and compared during manifest verification (`manifests.ts:108-121, 266-311`).
- `verifyRunArchive` rebuilds and hashes the archive before export (`archive.ts:225-299`).
- `elevatorSettlementTicketId` is state-derived and same-day replays are refused (`elevator.ts:1252-1272`; `logistics.ts:1397-1429`).
- `HERD_MOVEMENT_CAP` bounds retained rows with a state-derived high-water id (`livestock-movements.ts:54-72, 162-175`).

## Not verified / gaps

- The season-report guard's blind spot (M1) is shown by source inspection; no artifact was actually published.
- The later-day ticket replay (L1) was not executed; the conclusion relies on lot consumption.
- Movement-history loss (L2) is not measured.

## rg queries used

- `stripPrivateArtifactFields|assertPublicArtifactDisclosesNoSeed|verifySealedRunResultRecord|sealManifestContentHashes|verifyRunArchive|elevatorSettlementTicketId|HERD_MOVEMENT_CAP` over `src/farmbench`
- `persistElevatorSettlement|inventory: |filter\(|ticketId` over `src/farmbench/tools/registry/logistics.ts`

## Evidence summary

| Item | Class |
| --- | --- |
| Seal recomputation | source-verified |
| Archive verification | source-verified |
| Receipt id derivation | source-verified |
| Report-path seed gap (M1) | source-verified |
| Runtime behaviour | not re-probed |

## Enhancement pass

Re-verified against current source on 2026-12-08. Runtime was not re-probed: no dispatcher probe, no test run, no model provider, no lat CLI (fixed setup if it were probed: seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** M1 (`season/reports.ts:340` calls the guard with no seeds; `runner/results.ts:790-798, 804-806, 1415, 1479`); L1 (`engine/elevator.ts:1252-1272`; `tools/registry/logistics.ts:1413-1429, 1868-1879, 1968-1975`); L2 (`engine/livestock-movements.ts:54, 162-176, 400-411, 482`); seal/archive stages (`runner/results.ts:697-738`; `season/manifests.ts:108-121, 266-311`; `persistence/archive.ts:225-257, 278-281`).
- **Corrected:** L2's "slices to 256" is 256 plus a preserved earliest purchase row (up to 257), and the pagination reader is `livestock-movements.ts:400-411`, not `:482` (which is the evasion-marker scan).
- **Could not verify:** no runtime replay, publication, or cap-exhaustion was executed; M1's blind spot is source-inspection only.
- **Queries used (reads/greps):** `stripPrivateArtifactFields|assertPublicArtifactDisclosesNoSeed|verifySealedRunResultRecord` over `src/farmbench`; `sealManifestContentHashes|verifyRunArchive`; `elevatorSettlementTicketId|HERD_MOVEMENT_CAP`; direct reads of `runner/results.ts:690-819, 1390-1444`, `season/reports.ts:315-343`, `season/manifests.ts:90-134, 255-324`, `persistence/archive.ts:215-304`, `engine/elevator.ts:1235-1304`, `tools/registry/logistics.ts:1360-1579, 1850-1999`, `engine/livestock-movements.ts:40-89, 150-194, 400-494`.
- **Evidence classes:** source-verified for every material claim in this pass; no committed-artifact, runtime-probed, or historical evidence added.
- **Counts:** confirmed 2, corrected 1, invalidated 0, new 0.
