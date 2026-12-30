# Stage 11 — Byproducts and hive value

**Verdict: Fully functional (source-verified).**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=split`, `action=dispose_colony`, `action=sell_hive`; NAV read via scoring | `registry-livestock-bees-actions.ts`, `scoring.ts` | source-verified |
| Reachable | Split requires the shared `splitGate`, capacity < 30, a `colony-split` lot and an unreserved colony | `manageBeesSplit` | source-verified |
| Executed | Split creates a real daughter record (`colony.id`, halved population/honey/syrup/deficit/value) with `queenless` status and its own `lastSplitTick` recovery; id from `allocateColonyId` and persisted high-water | `manageBeesSplit`, `apiary-gates.ts#allocateColonyId` | source-verified |
| Executed | No manure stream exists for bees: the apiary tick does not produce manure, and the bees catalog `daily_manure_kg_per_head` is 0 (no mercure-style path) | `engine/bees.ts#createApiarySystem`, `catalog/data/apiary` | source-verified |
| Executed | Hive value is recomputed each tick from population share × health × (1 − sitingHazard) + syrup reserve value, and posted to NAV via `state.apiary[].valueCents` | `createApiarySystem`, `scoring.ts` | source-verified |
| Effective | `assertStateInvariants` rejects duplicate colony ids (`UNIQUE_ID_COLLECTIONS` 'apiary colony'), negative `valueCents`/population (`assertNonNegative`), and high-water below the highest live id | `invariants.ts`, `invariants-livestock.ts` | source-verified |
| Observable | `get_apiary_quality` publishes per-colony `hiveValueCents`, `population`, `healthPct`; NAV breakdown includes apiary | `foundation.ts#apiaryQuality`, `scoring.ts` | source-verified |
| Settled | Establish/split post asset; dispose/sell write off/settle once; winter loss writes off removed colony values | handlers, `createApiarySystem` | source-verified |
| Durable | Colony records, high-water and seams live in `FarmState` snapshots and are re-validated on every read | `persistence/snapshot-storage.ts` | source-verified |

## Findings

- **F-08 (Low):** establishing a hive charges 25000¢ cash but books `valueCents = 25000 × 80% = 20000`, so opening a hive causes an immediate ~5000¢ NAV drop. This is the documented health-weighted valuation (same formula runs each tick), but an agent comparing "hive value 25000" to NAV will see a mismatch. Fix: document the health-weighted basis in the observation or book the full value at acquisition.
- Split creates a genuinely independent colony record; `splitGate` prevents unready splits.
