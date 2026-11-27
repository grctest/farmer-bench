# Stage 3: Identity gates

Do `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot?

## Design intent

lat.md/marketing-channels#Specialty contracts and lat.md/compliance-trade: cleanout, isolation and off-type gates fail closed.

## Source-verified evidence

- `specialtyIdentityGates` (`specialty-contracts.ts:1128-1185`) AND-composes approvedSku/isolation/cleanout/offType/refuge/audit into `allMet`; called by `market-system.ts:1167` and `markets-specialty.ts:703,1181`.
- Cleanout is enforced by `cleanoutEvidenceStatus` inside the gate (`:1156-1160`); `cleanoutComplete` (`:247-253`) is a thin wrapper with **no live caller** — only the definition, public re-exports and tests reference it.
- The sale tool rejects failed gates with `IDENTITY_GATES_FAILED`, persisted `identityFailures`, `identityRecord` and `enablingTool: sample_lot` (`markets-specialty.ts:1187-1259`).

## Verdict

PARTIAL — gates are live and fail closed, but the doc-named `cleanoutComplete` helper is dead code.

## Finding (MEDIUM)

`cleanoutComplete` is advertised by `lat.md/marketing-channels.md:15` as a gate, yet no production caller exists; the live gate uses `cleanoutEvidenceStatus`.

**Evidence:** specialty-contracts.ts:247-253,1156-1160; lat.md/marketing-channels.md:15

**Fix:** Either route `specialtyIdentityGates`' cleanout check through `cleanoutComplete` (making it the single authority) or delete the dead helper and update the doc link to `cleanoutEvidenceStatus`.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
