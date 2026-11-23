# Stage 4 — Re-buy pivot

## Question

After the collections shrink, do re-buys mint fresh ids or recycle the ones just freed — and does the invariant catch it?

## Intended contract (docs)

`lat.md/core-primitives.md#Identifiers` says `createId` makes canonical, typed, run-local ids and `idSequence` extracts monotonic ordering. `lat.md/invariants.md#Invariant hub` says the hub rejects duplicate ids on each validated tick. `lat.md/agent-readiness.md#V3 findings remediation` (line 65) says V3's "duplicate notice ids are deduplicated"; `lat.md/invariants.md` promises general duplicate-id failure.

## What works

- Both re-buy tools are reachable and return `OK` through the dispatcher: `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:26`) and `buy_machine` (`src/farmbench/tools/registry/machinery.ts:225`). Probe P2 re-bought `row_hoe` successfully after the sale.
- The machine mint has a partial guard: `machinery.ts:273-281` and `:638-646` bump `nextMachineNumber` while an id `M-${n}` already exists, which prevents a same-tick duplicate among *currently present* machines. The `DUPLICATE_MACHINE` rejection at line 283-287 is live.

## What is broken or missing for an AI agent

- **Critical — duplicate herd id after cull/re-buy (probe P1).** `buyLivestock` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:952` does
  `herdId = \`H-${String(state.livestock.length + 1).padStart(3,'0')}\``
  with **no collision loop** (unlike the machine path). Sequence observed:
  `buy beef_cow_calf → OK, H-002`; `cull H-001 → OK, remainingHead 0`; `buy sheep → OK, H-002`.
  Final `livestock = [H-002, H-002]`; `duplicateHerdIds: true`; `assertStateInvariants` throws `state contains duplicate herd IDs`.
- **High — recycled machine id passes silently (probe P2).** Buy `row_hoe → M-11`; sell `M-11 → OK`; re-buy `row_hoe → M-11`. `reusedId: true`, `invariantAfter: "ok"`. The invariant only checks that `M-11` appears once in the *current* machines array; there is no record that it was previously issued to a different machine.
- **Format inconsistency (probe `idformat.ts`).** The machine mint uses `M-${length+1}` → `M-11`, but the canonical helper `createId('machine',11)` → `M-011`; `parseId('machine','M-11')` throws. An agent cannot rely on the documented prefix/parse contract.
- **The duplicate is accepted by the minting tool even under `validateAlways`.** Probe `validatealways.ts`: with `validateAlways` false **and** true, the second `buy_livestock` returns `ok:true, code:'OK', status:'ok'`; only the subsequent `end_phase` throws. `validateAlways` is consulted solely by `facade.ts#endPhase:268`, not by the tool boundary.

## Fix

1. Replace `registry-livestock-sales.ts:952` with an allocator that scans existing ids (or a monotonic counter) and returns a structured `DUPLICATE_HERD` rejection rather than emitting a colliding id: `while (used.has(candidate)) seq += 1`.
2. Apply the same allocator to `buy_machine` (`machinery.ts:273`, `:638`) and every other `array.length + 1` mint site identified by grep (work orders, apiary colonies, storage lots, scheduled items), using `createId`/`uniqueId` from `core/ids.ts`.
3. Persist a per-kind monotonic counter so a removed id is never reissued; add the regression probe P1/P2 as a fixed-seed test.

## Evidence citations

`--seed 1` probe `pivot.ts` P1 (`buy2 {code:'OK', data.herdId:'H-002'}`, `afterBuy2 ['H-002','H-002']`, `invariantAfterPivot 'state contains duplicate herd IDs'`) and P2 (`minted 'M-11'`, `reusedId true`, `invariantAfter 'ok'`); `validatealways.ts`; `idformat.ts`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock:952`; `src/farmbench/tools/registry/machinery.ts:273-287`, `:638-652`; `src/farmbench/engine/facade.ts#endPhase:268`.
