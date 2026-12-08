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

- Source-verified: AR-02 residual, AR-03, AR-04 and pass rows; AR-01 was re-checked in the enhancement pass and invalidated.
- Committed-artifact / historical: none relied on.
- Runtime-probed: none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon, `standard` herd detail assumed. The `realism_v1` cohort/individual distinction was not executed. Runtime marked **not re-probed**.

## Enhancement pass

Re-verified against current source (read-only; no bash, no tests, no dispatcher):

- AR-01 **invalidated**: `input-schema-fallbacks.ts:253-266` defines
  `REPRODUCTION_ID_ARG_KEYS` and merges it for `schedule_sync_protocol` and
  `transfer_embryo` via `TOOL_ARG_KEYS_BY_NAME` (287-315) -> `fallbackArgKeysFor`
  (973-992) -> `fallbackInputSchema` (`tools/registry.ts:259-273`);
  `registry-types.ts:325-326` aliases `donorId`/`recipientId`, and
  `V4_HANDLER_ARG_KEYS` includes `donorId`/`donor_id`/`recipientId`/`recipient_id`.
- AR-03 confirmed: recipient-only record `advanced-reproduction.ts:446-449`;
  no transfers cap in `invariants-extra.ts:607-627` or `FOUNDATION_BOUNDS`.
- AR-04 confirmed: `transferEmbryo:388-393` checks only open status; donor is
  unchecked too (`:371-387`).
- AR-02 residual confirmed: `:459-474` clamps `dueDay` and keeps
  `dueYearIndex`; `scheduleSyncProtocol:190-200` rolls the AI year correctly.
- NEW-01: `scheduleSyncProtocol:178-184` counts completed protocols against
  `maxSyncProtocols` (8) and never prunes them.

Not re-verified: runtime dispatch, profitability, conception rates for seed 42,
and the cohort/individual detail mode - runtime not re-probed.

Queries/reads: `engine/advanced-reproduction.ts` (full), `tools/registry/advanced-reproduction.ts`
(full), `tools/input-schema-fallbacks.ts` 200-319, 500-703, 740-992, 1340-1499;
`tools/registry-types.ts` 290-369; `state/invariants-extra.ts` 580-630;
`state/foundation-seams.ts` bounds.

Evidence classes this pass: source-verified for every disposition;
committed-artifact 0; runtime-probed 0; historical 0.
