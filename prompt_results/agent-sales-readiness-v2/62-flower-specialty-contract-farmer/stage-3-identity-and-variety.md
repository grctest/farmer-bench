# Stage 3 — Identity and variety

Intent: `specialtyIdentityGates` and `deriveIdentityRecord` must rebuild variety identity from lot state so a caller variety or mark cannot pass (`lat.md/compliance-trade#Specialty contracts and identity preservation`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `specialtyIdentityGates` (`engine/specialty-contracts.ts:1128-1185`; callers `market-system.ts:1167`, `markets-specialty.ts:703,1181`), `deriveIdentityRecord` (`markets-specialty.ts:286-392`; callers `:702,1177`), `floristVarietyRecordMet` (`specialty-contracts.ts:1059-1067`), `SpecialtyIdentityRecord` (`:1090`).

- `deriveIdentityRecord` derives the variety from `lot.specialtyIdentity?.variety ?? field?.specialtyIdentity?.variety ?? chain.seedLot?.productId` (`markets-specialty.ts:336-340`). Its own comment states a caller `variety` argument is never read. Cleanout evidence is derived from persisted work-order machine ids and hygiene records (`:297-348`), isolation from field/lot state (`:327-329`), off-type from seed purity (`:334,374-376`).
- `specialtyIdentityGates` activates the variety gate only when the terms row lists `variety_record` (`:1138-1145`) — true for `florist_recurring`. Missing persisted variety means `varietyMet = false` and `allMet = false` (`markets-specialty.ts:1151+` uses the same gates at settlement).
- Settlement explicitly lists caller `variety`, `varietyApproved`, `grade`, `offTypePct`, `cleanoutHoursLogged/Required`, `isolationDistanceM` as ignored args (`markets-specialty.ts:1365-1379`).

**Verdict:** `works` — identity is state-derived and a forged mark is reported ignored.

**Findings:** F-02 (published `cleanoutComplete` has no live production caller; gates use `cleanoutEvidenceStatus` at `specialty-contracts.ts:1156`).
