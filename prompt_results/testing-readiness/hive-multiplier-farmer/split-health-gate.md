# Split health gate — hive-multiplier farmer

## Verdict

**Guarded.** The live split handler calls the shared `splitGate`, which refuses unhealthy and withdrawal-blocked sources.

## Design intent (lat.md)

- `lat.md/livestock.md#Shared apiary gates` (`:39-47`) says `[[src/farmbench/engine/apiary-gates.ts#splitGate]]` is "the single source of truth for split timing": queenright, ≥10,000 population, health ≥ `[[...#SPLIT_MIN_HEALTH_PCT]]` (50), outside withdrawal, ≥5 kg syrup, and enough season left.
- `lat.md/invariants.md#Livestock and community` (`:27-29`) requires persisted animal identity invariants after a split.

## Source verification (source-verified)

- `src/farmbench/engine/apiary-gates.ts:27` — `SPLIT_MIN_HEALTH_PCT = 50`; `:80-114` — `splitGate(entry, ticks, rules)` accumulates blockers for queen status, population `< 10_000`, health `< SPLIT_MIN_HEALTH_PCT`, `honeyWithdrawalUntilTick > ticks`, syrup `< 5` and `day > 365 - recoveryDays` (`:106-112`).
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:913-927` — the live `manage_bees action=split` handler calls `splitGate(source, state.clock.ticks, rules)` and returns `VALIDATION_ERROR` with `splitBlockers` and `reason: 'published split readiness gate is not satisfied'` when not ready; no state mutation occurs before this check.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:935-947` — a second, explicit `LABEL_VIOLATION` gate rejects a source under mite treatment or inside withdrawal.
- `src/farmbench/engine/bees.ts:834-843` — the same gate drives the `apiary:split` alert, so advertisement and execution agree.

## Observed state changes / rejection codes / score effects

- **Runtime-probed (pure helper, synthetic state, no model provider):** `splitGate` with health 30 → `{ready:false, blockers:['colony health is below 50%']}`; with health 80 → ready. A withdrawal-stamped source also yields a blocker at `apiary-gates.ts:97-102` (source-verified; not separately probed).
- **Source-verified:** a refused split posts no ledger entry, consumes no `colony-split` inventory lot, and allocates no daughter id — all mutations occur after `:927`.
- **Rejection codes:** `VALIDATION_ERROR` (gate), `LABEL_VIOLATION` (treatment/withdrawal), `CAPACITY_EXCEEDED` (`max_colonies`, `:928-934`), `INSUFFICIENT_INVENTORY` (no split lot).
- **Score effect:** none on rejection; a successful split transfers value between parent and daughter by population and posts a `veterinary`/`inventory` ledger pair (`:1022-1080`), conserving value.

## Gap

No functional gap. The gate is authoritative and shared by the observation and the handler, which is exactly the intended design.

## Fix direction (prose only)

None required. Optional: include the gate's `blockers` in the `apiary:split` alert data so an agent can see *why* a split is not yet offered.
