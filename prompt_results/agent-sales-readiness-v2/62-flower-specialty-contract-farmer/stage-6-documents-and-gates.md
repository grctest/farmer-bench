# Stage 6 — Documents and gates

Intent: a missing filed document or failed `cleanoutComplete`/identity gate must block the contract sale through the dispatcher with a named enabling tool (`lat.md/compliance-trade#Specialty contracts and identity preservation`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `cleanoutEvidenceStatus` (`engine/specialty-contracts.ts:232-244`; callers `:251,1156`, `markets-specialty.ts:370`), `cleanoutComplete` (`:247-252`; callers only public re-exports `public/engine.ts:367`, `public/engine-finance.ts:233`), `specialtyIdentityGates` (`:1128`), `SPECIALTY_PROGRAMME_REQUIRED` and `UNACCEPTED_GRADE` (`markets-specialty.ts:1111-1170`).

- Gate failures return named codes before any ledger write: `SPECIALTY_PROGRAMME_REQUIRED` with `enablingTool: 'sign_specialty_contract'` for an ornamental lot without the florist programme (`markets-specialty.ts:1111-1121`); `UNIT_MISMATCH` (`:1133-1149`); `UNACCEPTED_GRADE` with `enablingTool: 'sample_lot'` for cull/off-grade bunches (`:1151-1170`).
- `specialtyIdentityGates` fails closed when a programme document is present but evidence is absent (`:1124-1135`, `:1160` uses `cleanoutEvidenceStatus`), and `engine/market-system.ts:1151-1177` applies the same gates to alert blocks.
- `cleanoutComplete` itself has **no production caller**: its only references are public re-exports. The live gate uses `cleanoutEvidenceStatus(...) === 'met'` (`specialty-contracts.ts:1156`). This is the prompt-cited helper being advisory-only (F-02).

**Verdict:** `works` for blocking and named reasons; `dead/missing` on the specific cited `cleanoutComplete` symbol.

**Findings:** F-02.
