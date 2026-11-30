# Stage 4 — Vaccination routing — preventive herd-health farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Care stamp | Evidence class |
|---|---|---|---|---|
| `run_herd_diagnostic kind=vaccinate`, `husbandry_task task=vaccinate`, `manage_livestock action=call_vet` | `tools/registry/herd-health.ts`, `tools/registry/animal-care.ts`, `engine/livestock/call-vet.ts#callVetLivestock` | `engine/livestock-disease.ts#vaccinateHerd`, `engine/vaccine-efficacy.ts#vaccineEfficacy` | no `recordCareTask` call in programme or vet route | source-verified |

## Complete trace

Pathogen/efficacy records, cold-chain roll, duplicate vaccination/charge guards, care-ledger writes and disease-risk consumers are wired, except that programme/vet vaccination does not stamp care (PHH-11).

## Findings touching this stage

- **PHH-11 (Low) — programme/vet vaccination never calls `recordCareTask`.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — PHH-11 remains open in current source. Current relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
