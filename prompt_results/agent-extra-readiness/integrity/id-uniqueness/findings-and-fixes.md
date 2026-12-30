# Findings and fixes

Severity-ranked findings for the id-uniqueness lens, re-derived 2026-12-29 from the current tree with fixed-seed (`seed 1`) probes. Evidence classes: `source-verified`, `runtime-probed`, `committed-reference`, `lat.md`.

## F1 — HIGH: `effects.emit` mints `NOTICE-<length+1>`, so a removed notice causes a duplicate-id fail-fast

- **Where:** `src/farmbench/engine/effects.ts` `case 'emit'` (lines 168-181) builds `id: \`NOTICE-${String(state.notices.length + 1).padStart(6, '0')}\``.
- **Live-caller chain:** `applyEffects` is called by `scheduler/index.ts` (emit effects for work-order lifecycle, lines 894-1490) and many tool paths.
- **Why it breaks:** state notices are not append-only. `src/farmbench/tools/registry/community.ts:1912-1923` filters a complaint notice out on respond; `src/farmbench/engine/sprayer-hygiene.ts:857-880` prunes expired pollinator notices and slices to 12. With a gap in ids (e.g. `NOTICE-000001`, `NOTICE-000003`), the next emit computes `length + 1 = 3` and duplicates `NOTICE-000003`. `applyEffects` then calls `assertStateInvariants` and throws; the agent sees `VALIDATION_ERROR / INVARIANT_VIOLATION` and the action is rejected.
- **Probe:** seed-1 state + notices `[NOTICE-000001, NOTICE-000003]` + `{type:'emit'}` → `TypeError: state contains duplicate notice IDs`; `uniqueNoticeId('NOTICE-000003', notices)` → `NOTICE-000003-2`.
- **Fix:** in `effects.ts` `emit`, import `uniqueNoticeId` and use `uniqueNoticeId(\`NOTICE-${code}-${state.clock.yearIndex}-${state.clock.day}\`, state.notices)` (or `stableNoticeId` on a stable event key). Do not derive an id from `notices.length`.

## F2 — HIGH: `nextMachineId` can re-mint an id still referenced by a persisted notice (no high-water)

- **Where:** `src/farmbench/core/ids.ts#nextMachineId` (lines 251-270) computes the next sequence from live machines plus `finance.termLoans`, `workOrders`, `scheduled`, `programsState.applications`, `machineAuctions`. It does not scan `state.notices` and there is no persisted machine high-water.
- **Live-caller chain:** `tools/registry/machinery.ts:949` (`buy_machine`) and `:1872` (`lease_machine`).
- **Why it breaks:** `engine/machinery-system.ts#repossessExpiredLeases` (lines 1705-1741) removes a returned leased machine and emits `NOTICE-LEASE-EXPIRED-<year>-<day>-<machineId>` but does **not** clear the lease-payment `scheduled` rows. Those stale rows currently keep `M-1` in `nextMachineId`'s scan (so the seed-1 re-lease got `M-2`). Once those rows are cleaned (or for any machine removal that leaves no scanned reference), `nextMachineId` returns `M-1` again even though the notice still names `M-1`.
- **Probe:** seed-1 synthetic states: with machine + scheduled → `M-2`; after machine+scheduled removed → `M-1`; with only `NOTICE-LEASE-EXPIRED-0-1-M-1` → `M-1`.
- **Fix:** persist a `machineIdHighWater` (mirroring `herdIdHighWater` / `apiaryColonyHighWater`) and stamp it in `buy_machine`/`lease_machine`; include it in `nextMachineId`. Also scan `state.notices` (and `ledger` memos) as references as a belt-and-braces guard.

## F3 — MEDIUM: machine/worker ids are not canonical `PREFIX-###`; `parseId` rejects them

- **Where:** `src/farmbench/core/ids.ts#nextMachineId` returns `M-${n}` (no `padStart(3,'0')`, lines 266-270); `tools/registry/labor.ts:627` builds `W-${nextSequenceNumber('worker', existing)}`.
- **Why it breaks:** `src/farmbench/core/ids.ts#parseId` requires `^PREFIX-(\d{3,})$` (line 92). `parseId('machine','M-1')` throws `Expected a machine ID in M-### format`. Docs (`lat.md/core-primitives.md#Identifiers`) state every id is zero-padded and canonical, so downstream consumers that parse or brand the id fail.
- **Probe:** `buy_machine` returned `machineId: "M-1"`; `parseId('machine','M-1')` threw; `parseId('machine','M-001')` returned `M-001`.
- **Fix:** have `nextMachineId` return `createId('machine', nextSequenceAboveReferences(...))` and pad the worker id via `createId('worker', ...)` (or `String(n).padStart(3,'0')`).

## F4 — MEDIUM: livestock sell never removes the herd row, so the "collection shrinks" pivot is unreachable

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestock` (line 2770, writes `livestock[index] = ...` and keeps the row); `buy_livestock` (line 1943) finds the zero-head species row (`existingIndex >= 0`) and reuses its id.
- **Why it matters:** the prompt's sell pivot ("collections shrink and ids are freed") cannot happen for livestock; a same-species re-buy returns `H-001`, and `extendedSystems.herdIdHighWater` is never exercised. An agent cannot distinguish a newly purchased herd from a restock. The uniqueness invariant is unharmed, but the re-allocation path is untested by the pivot.
- **Probe (seed 1):** sell 60 layer head → `H-001.head = 0`, `livestock.length` stays 1; re-buy layer → `herdId: H-001`, high-water `null`.
- **Fix (owner decision):** if zero-head herds are meant to be pruned, filter them at the sell/night boundary and let `allocateHerdId` + `herdIdHighWater` mint `H-002`; otherwise document that a sell-to-zero row is retained and that re-buy restocks the same id.

## F5 — MEDIUM: two lease-expiry implementations; one leaves orphaned scheduled lease payments

- **Where:** `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases` (1705-1741) and `src/farmbench/engine/finance/obligations-night.ts` (566-600) both remove leased machines at expiry.
- **Why it matters:** `machinery-system` runs and returns the machine without filtering `scheduled` `lease_payment` rows; `obligations-night` has the cleanup filter but sees no leased machine to remove. The leftover `LEASE-M-1-*` payments reference a returned machine (and incidentally mask F2). This is dead/duplicate code with a real side effect.
- **Probe (seed 1):** after forced expiry, `state.scheduled` still held `LEASE-M-1-2` … `LEASE-M-1-12`; `M-1` was absent from `machinery.machines`.
- **Fix:** delete the duplicate lease-expiry path; have `repossessExpiredLeases` filter `scheduled` items with `kind === 'lease_payment' && productId === machineId` exactly as `obligations-night.ts` does, or route both through one shared helper.

## F6 — LOW: cross-collection overlap (`home_place_40` parcel + lease) is unchecked

- **Where:** opening state in `src/farmbench/engine/state/opening-scenarios.ts` (parcel `home_place_40`; lease agreement `leaseId: home_place_40`); `invariants.ts#assertUniqueIds` checks each `UNIQUE_ID_COLLECTIONS` row independently (lines 1515-1526).
- **Why it matters:** the prompt asks for a cross-collection comparison; the hub cannot flag a value shared between two collections. This one is benign-looking (the home place's lease row shares its parcel id), but it means cross-collection uniqueness is not enforced.
- **Probe (seed 1):** 26 ids collected across all sets; only duplicate is `home_place_40` (`parcels`, `leases`), both before and after the pivot.
- **Fix:** either give the opening owned-land lease a distinct id (`LEASE-home_place_40`), or add an explicit cross-collection collision check to `assertUniqueIds` for collections whose namespaces must be disjoint.

## F7 — LOW: uniqueness is absent from the cheap every-tick summary tier

- **Where:** `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` (lines 282-312) checks schema/cash/counters only; `assertUniqueIds` is only in the full hub.
- **Why it matters:** the prompt's "per-tick invariant" is satisfied only at validated boundaries (tool commit, Night close, `FARMBENCH_VALIDATE=always`); a duplicate introduced mid-tick is caught later.
- **Fix:** if per-tick id uniqueness is required, run `assertUniqueIds` (or a cheap subset) from `assertSummaryInvariants`; otherwise document the validated-boundary cadence explicitly in `lat.md/invariants.md`.

## F8 — LOW: notice dedup has no high-water and `stableNoticeId` is not on the emit path

- **Where:** `src/farmbench/core/ids.ts#uniqueNoticeId` (line 335) compares only the current list; `stableNoticeId` (line 322) is exported but unused by the emit path.
- **Why it matters:** `uniqueNoticeId`'s promise ("re-emitting the same event key resolves the same id") only holds while the notice stays in the list. After a removal (F1 paths), re-emitting the same base re-mints the old id. `assertNoticeStableIdReemission` runs only with `FARMBENCH_VALIDATE_SUMMARY`.
- **Fix:** maintain a bounded `noticeIdHighWater` (or derive ids from `stableNoticeId`) and route writers through it; enable `assertNoticeStableIdReemission` by default for the emit path.

## Notes

- Nothing in the twelve typed collections was duplicated by the seed-1 sell/re-buy probe; the invariant is live and fail-fast on the primary boundary.
- Severity reflects impact on the agentic loop and id contract, not exploitability.
