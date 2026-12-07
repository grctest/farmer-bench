# Stage 2 - Exposure

Does `openAirExposureLossBu` apply the uncovered and vermin multipliers from persisted stage state?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | The helper is exported and has a live Night caller. |
| Reachable | Yes | `grainNightShrinkLoss` calls it for every staged grain/oilseed lot. |
| Executed | Source-verified | `src/farmbench/engine/market-system.ts:561` calls `grainNightShrinkLoss`. |
| Effective | Partial | Loss is applied, but from constants, not persisted cover/vermin state. |
| Observable/recoverable | Partial | No cover or staging-control action exists. |
| Settled/durable | Yes | Loss is written to lot quantity/value and posted to the ledger. |
| Repeatable/economical | Partial | Repeats nightly, but the agent cannot change the multipliers. |

## Per-stage trace

- **Tool/schema:** no dedicated exposure tool. Staging is implicit in `store_grain` / `manage_storage` availability.
- **Registration/availability:** `store_grain` assigns a lot to a bushel structure (`src/farmbench/tools/registry/storage.ts:1869-1875`). `manage_storage` actions are `prep_bin`, `assign_bin_observer`, `bait`, `bin_prep_status`, `enter_bin`, `dry_batch`/`dry`, `aerate`, `hold_flowers`, `protect_clamp`, `move` and `estimate` (`src/farmbench/tools/registry/storage.ts:1593-1601`, `1810-1863`). No action covers a staged lot.
- **Handler:** `grainNightShrinkLoss` (`src/farmbench/engine/drying.ts:388`), called from the Night storage pass (`src/farmbench/engine/market-system.ts:561`).
- **Engine mutation:** `stagedOutdoor` is true when the lot is unstored, the structure is missing, or the structure's capacity unit does not match (`src/farmbench/engine/market-system.ts:542-546`). The branch calls `openAirExposureLossBu(quantity, 1, 0.001, prepMultiplier, OPEN_AIR_UNCOVERED_MULTIPLIER, OPEN_AIR_VERMIN_MULTIPLIER)` (`src/farmbench/engine/drying.ts:333-344`).
- **Scheduler/Night caller:** Night phase of `createMarketSystem` (`src/farmbench/engine/market-system.ts:436-567`).
- **Persisted state/invariants:** the only persisted inputs are the lot quantity, moisture and wet clock. There is no `covered`, tarp, staging-bait or vermin-control field on the lot.
- **Observation/alert:** no staged-cover alert; wet-limit notices exist (`src/farmbench/engine/market-system.ts:419-433`).
- **Ledger/NAV:** loss flows into `storageLossCents`, which posts `losses` debit / `inventory` credit (`src/farmbench/engine/market-system.ts:598`, `630-636`). NAV reads the reduced lot value (`src/farmbench/engine/scoring.ts:565-569`).
- **Source symbols:** `OPEN_AIR_UNCOVERED_MULTIPLIER` = 1.5 and `OPEN_AIR_VERMIN_MULTIPLIER` = 1.4 (`src/farmbench/engine/drying.ts:201-204`); `openAirExposureLossBu` (`src/farmbench/engine/drying.ts:244`).
- **Evidence class:** source-verified.

## What works

Open-air loss is not a notice-only seam. It reduces real bushels, reduces lot value, and posts a balanced ledger entry. Uncovered staging is materially more expensive than a prepared bin: the two multipliers compose to `1.5 x 1.4 = 2.1`.

## What is broken or missing

Both multipliers are hard-wired at the only live call site. The agent cannot cover the grain, and vermin pressure is not read from bait, sanitation or pest state for staged lots. This is finding `ENV72-H1`.
