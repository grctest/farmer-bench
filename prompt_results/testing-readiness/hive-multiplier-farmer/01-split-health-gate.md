# 01 — Split health gate

The hive-multiplier tactic tries to split an unhealthy or withdrawn colony so
the parent keeps half a hive and the daughter mints a brand-new billable id.
The shared gate must refuse that split before any id is allocated.

## Design intent

- `lat.md/livestock.md#Apiary` (Shared apiary gates): `splitGate` is "the single
  source of truth for split timing", requiring `healthPct >= SPLIT_MIN_HEALTH_PCT`
  (`50`), population ≥ 10,000, queenright, outside a honey withdrawal, ≥ 5 kg
  syrup, and enough season for recovery.
- `lat.md/tool-domains.md#Bee and apiary actions`: `manage_bees` routes `split`
  to `manageBeesSplit`; the handler must apply the published gate.
- `lat.md/invariants.md#Livestock and community` and
  `lat.md/state-model.md#Core and extensions`: colony ids are unique and the
  persisted `apiaryColonyHighWater` mark cannot lag a live `B-<n>` id.

## Source check (source-verified)

- `src/farmbench/engine/apiary-gates.ts#SPLIT_MIN_HEALTH_PCT` = `50` (line 35).
- `src/farmbench/engine/apiary-gates.ts#splitGate` (line 93) pushes the blocker
  `"colony health is below 50%"` when `entry.colony.healthPct < 50`, and
  `"colony is inside a treatment withdrawal"` when
  `entry.honeyWithdrawalUntilTick > ticks`.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit`
  (line 977) calls `splitGate(source, state.clock.ticks, rules)` at line 1033
  and returns `VALIDATION_ERROR` with `splitBlockers` before
  `allocateColonyId` (line 1105) or any apiary mutation.

## Runtime probe (seed = 1, runtime-probed)

Setup: start from the canonical opening, `manage_bees action=establish`,
inject a `colony-split` inventory lot (qty 3, 6,000c each), set the clock to
day 120, and set the colony `population = 20,000`, `syrupReserveKg = 10`.

### Unhealthy source (`healthPct = 40`)

- `splitGate(entry, ticks)` → `{ ready: false, blockers: ["colony health is below 50%"] }`.
- `manage_bees action=split colonyId=B-001 inventoryLotId=split-lot` →
  `status: rejected`, `code: VALIDATION_ERROR`,
  `data.splitBlockers: ["colony health is below 50%"]`,
  `data.reason: "published split readiness gate is not satisfied"`.
- State unchanged: `apiary.length` stays `1`, inventory `split-lot.quantity`
  stays `3`. No ledger posting, no score effect.

### Withdrawn source (`honeyWithdrawalUntilTick = ticks + 40`)

- `splitGate(...)` → `{ ready: false, blockers: ["colony is inside a treatment withdrawal"] }`.
- Handler → `code: VALIDATION_ERROR`, same blocker; no mutation.
- Note: the withdrawal rejection surfaces as `VALIDATION_ERROR` from the gate,
  not the later `LABEL_VIOLATION` branch at
  `registry-livestock-bees-actions.ts:1056` (that branch's withdrawal half is
  unreachable — see findings).

### Boundary

- At exactly `healthPct = 50`, only the `< 50` check is false, so health
  alone does not block; all other blockers still apply (`SPLIT_MIN_POPULATION`,
  syrup, queenright, recovery, season, withdrawal).

## Verdict for this path

Gate is authoritative and state-derived; an unhealthy or withdrawn source
cannot be split and no new colony id is minted. Expected refusal observed.
## Implementation note (2026-12-31)

The unreachable withdrawal half of the `LABEL_VIOLATION` guard in
`manageBeesSplit` was removed: the branch now only covers `miteTreatment` and
returns reason `cannot split a colony during mite treatment`. Withdrawal
continues to be refused by `splitGate` as `SPLIT_NOT_READY`. Verified by
`HB-14` in `tests/unit/entity-readiness/animals-honey-bees.test.ts`.
