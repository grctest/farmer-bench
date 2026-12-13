# Stage 3 - Refuge

Trace order-time `refugeAcres`/`refugeTotalAcres` validation and the planting-side refuge gate; verify persisted evidence, required share, shortfall codes, and recovery.

Verdict: **Not functional** - the gate is inert (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `order_input` reads `refugeAcres`/`refugeTotalAcres` with aliases (`src/farmbench/tools/registry/inputs.ts:291-296`); `plant_field` reads both (`src/farmbench/tools/registry-work-order-planting.ts:1560-1570`). | source-verified |
| Executed | `src/farmbench/engine/input-market.ts#refugeOrderGate` (`input-market.ts:1250-1320`) resolves a requirement through `#refugeRequirementForSeedProduct` (`:1167-1200`), which needs a signed contract whose `documents` (or programme terms) match `/refuge/i`. | source-verified |
| Inert | No `SPECIALTY_PROGRAMME_TERMS` document list contains a refuge document (`src/farmbench/engine/specialty-contracts.ts:665-1010`), and `file_specialty_document` only accepts documents from that list (`src/farmbench/tools/registry/markets-specialty.ts:560-616`), so `contract.documents` can never gain one. `refugeRequirementForSeedProduct` therefore always returns `undefined` and the gate always returns `OK`. | source-verified |
| Planting side | `src/farmbench/tools/registry-work-order-planting.ts:1557-1600` runs the strict check only when `signedRefugeRequirement` is true (never) or a caller passes `refugePolicy: 'strict'`; even then `refugeOrderGate` returns `OK`, so `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` can never be raised. | source-verified |
| Asymmetric downstream | An attested refuge acreage is persisted onto the seed lot's `specialtyIdentity` (`input-market.ts:860-890`). With an insufficient share, the order still succeeds with only a `SEED_REFUGE_SHORTFALL` notice (`:930-955`), but the later specialty identity gate rejects the lot (`src/farmbench/engine/specialty-contracts.ts:1246-1256`), so the premium is lost after the fact. | source-verified |
| Recoverable | No shortfall code is reachable from the public surface, so there is nothing to recover from at order time. | source-verified |

## Trace

- `order_input { refugeAcres, refugeTotalAcres }` -> parameter band validation (acres within [0,total], total > 0) (`inputs.ts:298-320`) -> `refugeOrderGate` (no-op) -> `placeInputOrder` seeds identity with refuge fields -> `seedOrderRefugeCheck` non-strict branch computes compliance and warns only.
- `plant_field { refugePolicy: 'strict' }` -> `seedOrderRefugeCheck` strict -> `refugeOrderGate` (no-op) -> planting proceeds.

## Assessment

This is the prompt's still-open M-64-2/M-64-3, re-confirmed at current source. The advertised "refuge compliance" loop exists as code but has no activation path; a programme document list containing a refuge record (or a catalog trait seed) is required. The only live refuge consequence is the settlement-side identity gate, which can penalize an attested shortfall the order path accepted with a warning.
