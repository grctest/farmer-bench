# Verification - advanced-reproduction farmer

## What was verified

- Exact protocol IDs `ovsynch`, `presynch`, `co_synch` and their costs/intervals/efficacy (source-verified).
- Booking enforces breedable species, readiness, one incomplete protocol, record cap, cash, and posts a balanced ledger entry.
- Night resolution uses the recorded AI year/day with weather, efficacy and the `breeding.conception` stream, completes once and only sets `bred` when still open.
- Embryo transfer enforces distinct herds, compatible species, open recipient, cash, seeded success and a unique id; only the recipient receives a record.
- `aiDay` is computed with year rollover and only bounded by the invariant; the residual day-365 clamp is on the ET forecast row.
- The transfer list has no length cap in `assertExpansionState`.

## What was not verified

- No runtime run, dispatcher probe or model provider; "not re-probed".
- The minified `input-schema-fallbacks.json` table could not be inspected without a shell; AR-01's TS-layer evidence is source-verified, the JSON-layer is not re-verified.
- Profitability and conception rates for seed 42 are unknown.

## Queries and reads

- `grep aiDay|aiOrdinal` over `src/farmbench` -> `advanced-reproduction.ts`, `invariants-extra.ts:616-617`, `herd-state.ts:54`.
- `grep maxSyncProtocols|transfers|protocols` in `foundation-seams.ts` and `invariants-extra.ts`.
- Read `engine/advanced-reproduction.ts` in full; `tools/registry/advanced-reproduction.ts` in full; `tools/input-schema-fallbacks.ts` 520-608, 710-990; `engine/state/invariants-extra.ts` around 607-625.

## Evidence summary

- Source-verified: AR-01 (TS layer), AR-02 residual, AR-03, AR-04 and pass rows.
- Committed-artifact / historical: none relied on.
- Runtime-probed: none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon, `standard` herd detail assumed. The `realism_v1` cohort/individual distinction was not executed. Runtime marked **not re-probed**.
