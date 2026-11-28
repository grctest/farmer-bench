# Stage 3 — Identity and variety

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/compliance-trade.md#Compliance and trade integrity#Specialty contracts and identity preservation`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with a forged caller variety; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source path shows the caller label is discarded by `deriveIdentityRecord` before the gate; committed proxy delta 11,948c seed 3 is **committed-artifact** with no forged arm.
- Source symbols inspected: `tools/registry/markets-specialty.ts#deriveIdentityRecord` (`:286-392`, called at `:1177`); `engine/specialty-contracts.ts#specialtyIdentityGates` (`:1128-1185`, called at `markets-specialty.ts:1181`), `#SpecialtyIdentityRecord` (`:1090`), `#specialtyIdentityFailures` (`:1187`), `#cleanoutEvidenceStatus` (`:232`).

Identity is rebuilt from lot/field state; a caller-supplied variety cannot pass the gate. The `cleanoutComplete` boolean twin is dead (F-02).
