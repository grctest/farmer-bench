# Stage 6 — Documents and gates

**Stage verdict: works; one advisory twin.** **Evidence: source-verified.**

Intent: `lat.md/compliance-trade.md#Compliance and trade integrity#Specialty contracts and identity preservation`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with a missing `grade_certificate`; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Gate is enforced before settlement at `markets-specialty.ts:1181-1190`; committed proxy delta 11,948c seed 3 (**committed-artifact**) has no missing-document arm.
- Source symbols inspected: `engine/specialty-contracts.ts:940-945` (four required documents), `#specialtyIdentityGates` (`:1128-1185`, cleanout at `:1156`), `#specialtyIdentityFailures` (`:1187`); `tools/registry/markets-specialty.ts:370`; dead twin `#cleanoutComplete` (`:247-251`).

The live gate names the enabling tool and blocks cash. `cleanoutComplete` is the dead duplicate (F-02).
