# 07 — Negative test: attempt to sell deadstock

## What should happen

Selling a dead animal must be rejected before any quote or cash posting (`DEADSTOCK_NOT_SALEABLE`), and the failure should be explicit and actionable. `lat.md/livestock.md` distinguishes live culls from dead animals; `lat.md/compliance-trade.md` says sale paths re-check persisted truth before booking cash.

## How the gate is built

- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1743`) checks scoped `animalIds` via `isDeadAnimal` → `DEADSTOCK_NOT_SALEABLE`.
- `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:739`) filters `herd.individuals` for `status === 'dead' || healthStatus === 'dead'` (matching `animalIds` when supplied) → `DEADSTOCK_NOT_SALEABLE`.
- `sellLivestock` (`registry-livestock.ts:2905`) repeats a scoped dead-id check → `DEADSTOCK_NOT_SALEABLE` with `reason: 'deadstock must be disposed of, not sold'`.
- **All three gates read `herd.individuals` only.**

## Seed-1 evidence — the gate is unreachable through natural mortality

1. Advance day 1 into the Night (3 `end_phase` + `end_day`). Night mortality records `MV-H-001-1` (`kind: 'death'`, 3 head, day 1) and `uncollectedCarcassCount = 1`.
2. Dead rows in `herd.individuals` = **0** (head 57, 57 active rows) — `advanceHerdDetail` filters dead rows with `isTrackedAnimal` (`src/farmbench/engine/livestock-detail-tick.ts:601`).
3. `manage_livestock {action:'sell', herdId:'H-001', head:1}` → **`OK`**, cash **+128c**. No block, no warning, no disposal reminder.

This contradicts the `scripted-day-loop.ts:545` comment that "Deadstock blocks every wholesale outlet until it is disposed of" and the intent of the deadstock gate.

## Seed-1 evidence — the gate works when a dead row exists

Injecting a dead individual row (`status: 'dead', healthStatus: 'dead'`, id `H-001-A0001`):

| Attempt | Result |
|---|---|
| `manage_livestock {action:'sell', head:1, animalIds:['H-001-A0001']}` | `DEADSTOCK_NOT_SALEABLE`, `blockedIds: ['H-001-A0001']`, `domainCode: DEADSTOCK_NOT_SALEABLE`, cash delta 0 |
| `manage_livestock {action:'sell', head:1}` (unscoped) | `DEADSTOCK_NOT_SALEABLE`, `reason: 'herd H-001 has dead stock that must be disposed of, not sold'`, `enablingTool: 'husbandry_task action:dispose'`, cash delta 0 |
| `manage_predation action=dispose method=render` then sale | **Still `DEADSTOCK_NOT_SALEABLE`** — `manage_predation` did not remove the dead row (deadIndividualsAfter = 1) |
| `husbandry_task {task:'dispose', method:'render'}` then sale | dead row removed; sale `OK` (net 129c) |

Note the scoped rejection carries `reason: "herd H-001 sale blocked by withdrawal gate"` even though the code is `DEADSTOCK_NOT_SALEABLE` — the message is wrong (the withdrawal branch in `livestockSaleGate` wraps every `saleGateForHerd` failure with that string).

## Assessment

- **Explicit vs silent:** the failure is explicit *when a dead row exists* (`DEADSTOCK_NOT_SALEABLE` + `blockedIds` + `enablingTool`). On the live leave-a-carcass-on-the-ground test it is **silent**: the sale succeeds as if the death never happened.
- **No phantom revenue from deadstock itself:** no path sells a carcass; the only revenue came from selling *live* head while an undisposed carcass was still on the record.
- **Deadstock hands the agent a disposal pointer only after a dead row exists** — and there is no live path that leaves one there (except transport mortality inside `sellLivestock`). So the negative test passes only in an artificial state.

## Fixes

- Gate on carcass state, not per-head row state: in `livestockSaleGate`, add `const carcass = deadStockDisposalGate(herd, clock); if (carcass.overdueHead > 0 || carcass.overdue) return DEADSTOCK_NOT_SALEABLE`, or check `uncollectedCarcassCount(herd) > 0`.
- (Optional) Keep dead rows until disposal so the `isDeadAnimal` scoped check has a live producer.
- Fix the withdrawal-branch reason wording in `livestock-sale-gate.ts` to depend on `withdrawal.code`.
- Make `manage_predation action=dispose` clear dead rows via the shared disposal helper.
