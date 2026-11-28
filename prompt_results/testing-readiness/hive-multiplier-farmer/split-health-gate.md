# Split health gate — hive-multiplier farmer

## Verdict

**Guarded.** The live split handler calls the shared `splitGate`, which refuses unhealthy and withdrawal-blocked sources.

## Design intent (lat.md)

`lat.md/livestock.md#Apiary` / `#Shared apiary gates` says `[[src/farmbench/engine/apiary-gates.ts#splitGate]]` is the single source of truth for split timing: queenright, ≥10,000 population, health ≥ `SPLIT_MIN_HEALTH_PCT`, outside withdrawal, ≥5 kg syrup, enough season left. `lat.md/invariants.md#Livestock and community` requires animal identity invariants after a split.

## Current-source verification

- **runtime-probed** `SPLIT_MIN_HEALTH_PCT` → `50`.
- **source-verified** `apiary-gates.ts:27` defines it; `:80-114` `splitGate` accumulates blockers for queen status, population `< 10_000`, health `< 50`, `honeyWithdrawalUntilTick > ticks`, syrup `< 5` and `day > 365 − recoveryDays` (`:106-112`).
- **source-verified** `tools/livestock/registry-livestock-bees-actions.ts:913-927` — the live `manage_bees action=split` handler calls `splitGate` and returns `VALIDATION_ERROR` with `splitBlockers` when not ready; no mutation precedes the check. `:935-947` adds a `LABEL_VIOLATION` gate for treatment/withdrawal.
- **source-verified** `bees.ts:834-843` drives the `apiary:split` alert from the same gate, so advertisement and execution agree.

## Observed state changes / rejection codes / score effects

- **source-verified:** a refused split posts no ledger entry, consumes no `colony-split` lot and allocates no daughter id — all mutations occur after the gate.
- **Rejection codes:** `VALIDATION_ERROR` (gate), `LABEL_VIOLATION` (treatment/withdrawal), `CAPACITY_EXCEEDED` (`max_colonies`), `INSUFFICIENT_INVENTORY` (split lot).
- **Score effect:** none on rejection; a successful split transfers value between parent and daughter and posts a balanced ledger pair, conserving value.

## Gap

No functional gap. The gate is authoritative and shared by observation and handler.

## Fix direction (prose only)

None required. Optional: include `blockers` in the `apiary:split` alert data so an agent can see why a split is not yet offered.

**Evidence: source-verified + runtime-probed constant.**
