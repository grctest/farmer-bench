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
