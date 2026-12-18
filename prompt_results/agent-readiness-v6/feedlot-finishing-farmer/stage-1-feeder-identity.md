# Stage 1 — Feeder identity (buy-in age and placement weight)

**Claim under test:** `buyLivestock` stamps a valid feeder age and `FEEDLOT_PURCHASE_WEIGHT_KG` sets opening weight; no invalid birth year or invented heavy animal.

## Evidence matrix

| Claim | Current source symbol | Evidence class | Gate(s) |
|---|---|---|---|
| `buy_livestock` is registered once, provider-visible, phase M/A/E, accepts `species=feedlot` | `src/farmbench/tools/livestock/livestock.ts:88-150` (`livestockToolEntries`, order 81.1); `src/farmbench/catalog/schemas.ts:319-329` (`ANIMAL_IDS` includes `feedlot`) | source-verified | Exposed |
| No opening-state prerequisite; available from an empty farm | `livestock.ts:106-149` — no `available`/`prerequisite` on `buy_livestock`; `src/farmbench/tools/registry.ts:1054-1088` (`availableToolsForState`) | source-verified | Reachable |
| Caller age/weight/adult flags are ignored; age comes from contract or engine curve | `registry-livestock-sales.ts:1930-1941` (`ignoredPurchaseArgs`), `:1947-1983` (`ageDays`) | source-verified | Executed, Effective |
| Placement weight is the shared published constant | `src/farmbench/engine/livestock-growth.ts:44` `FEEDLOT_PURCHASE_WEIGHT_KG = 380`; `registry-livestock-sales.ts:1970-1971,2231-2233` | source-verified | Effective |
| Feeder age floor: max(wean floor 180, curve-derived age at 380 kg ≈ 43 d) → 180 days | `registry-livestock-sales.ts:1963-1969`; `livestock-growth.ts:256-262,234-253`; `weightAtAgeKg` feedlot curve `:62-73,179-203` | source-verified (arithmetic) | Effective |
| Ledger debit livestock + inventory, credit cash; 3-day starter feed/water reserve | `registry-livestock-sales.ts:1997-2014,2131-2148` | source-verified | Settled |
| Purchase movement recorded; movement cap/high-water ids | `registry-livestock-sales.ts:2162-2194,2253-2261`; `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` | source-verified | Observable, Settled |
| Species cap (feedlot 60) enforced before mutation | `registry-livestock-sales.ts:1870-1897`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified | Reachable, Settled |
| Herd state validated on night close/snapshot | `src/farmbench/engine/facade.ts#endPhase` → `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (per `lat.md/simulation.md#Farm state and invariants`) | source-verified | Settled |

## Complete end-to-end trace

- **Public tool / exact schema:** `buy_livestock` (order 81.1, domain `livestock`, action `buy`, phase `M/A/E`). Input schema (TypeBox, `livestock.ts:112-147`): required `species` (union of `ANIMAL_IDS` minus `bees`, includes `feedlot`), required `head` (integer ≥1); optional `housing` (`confined`|`range`), `housingId`, `lactating`, `lactationDay`, `daysBred`. Handler also reads aliases `speciesId`, `headCount`, `rationId`-style keys through `stringArg`/`numberArg`.
- **Registration & availability predicate:** single `TOOL_REGISTRY` entry; `availableToolsForState` (registry.ts:1054) admits it from an empty farm (no `available`/`prerequisite`, not in `LIVESTOCK_ONLY_TOOLS`). Buying flips `hasDomain(state,'livestock')` via `src/farmbench/engine/active-domains.ts:11-15`, which unlocks `manage_livestock`/`sell_product` in the same or later phase.
- **Handler:** `registry-livestock-sales.ts#buyLivestock` (`:1812+`). Validates catalog species, head, housing/cap, cash (`:2024-2035`), posts ledger, writes a new `HerdState` or restocks an existing one.
- **Engine mutation:** new herd gets `avgWeightKg: FEEDLOT_PURCHASE_WEIGHT_KG` (380), `daysSinceBirth: 180`, `valueCents = costCents`, `healthPct: 100`, 3-day `feedReserveKg`/`waterReserveL`, `housing`, `premisesId`, and a `purchase` movement (`:2201-2251`). Caller-supplied `ageDays`/`daysSinceBirth`/`adult`/`bred` are echoed in `ignoredPurchaseArgs` (`:1930-1941`) — an agent cannot invent a birth year or a heavy animal.
- **Scheduler / Night caller:** none at purchase; the livestock Night tick (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`) advances `daysSinceBirth` and recomputes `avgWeightKg` from consumed feed.
- **Persisted state & invariants:** `assertLivestock` + night invariant gate; `HERD_CAPACITY_CAPS['feedlot'] = 60` checked unconditionally at `:1884-1897`.
- **Observation / alert:** `get_observation` herd rows (`src/farmbench/engine/observe.ts#buildObservation`), `get_livestock_movements` (paged 50, `src/farmbench/tools/registry/foundation.ts:173`), herd detail with age/weight via `HerdDetailView`.
- **Ledger / NAV settlement:** `postLedgerEntry` (`:2131-2148`) debits `livestock` (purchase price) and `inventory` (starter feed), credits `cash`; `finance.cashCents` derived from the ledger only after copperLedger changes. Scoring reads livestock value through `src/farmbench/engine/scoring.ts`.
- **Exact source symbol (owner):** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG`.

## Gate verdict

| Gate | Verdict |
|---|---|
| Exposed | Pass — one registry entry, correct phase/domain, schema admits `feedlot`/`head` |
| Reachable | Pass — no hidden prerequisite, cap/cash gates explicit |
| Executed | Pass — dispatcher → handler → ledger + state |
| Effective | Pass — 380 kg / 180-day age persisted; caller labels ignored |
| Observable and recoverable | Pass — observation + movements page disclose the purchase |
| Settled and durable | Pass for a single batch (see FL-05 for the restock path) |
| Repeatable and economical | **Fail for restock** — see FL-05 (Critical) |

## Findings touching this stage

- **FL-05 (Critical, new, source-verified):** on a restock onto an existing feedlot herd, `:2179-2182` writes `avgWeightKg: purchaseWeightKg` **only when `herd.avgWeightKg === undefined`**. Because the first purchase already set 380 kg and the night tick grows it, a second batch is merged without weight-averaging: `head` increases but `avgWeightKg` stays at the heavier existing value. Live sale pricing uses `herd.avgWeightKg` (`registry-livestock.ts#liveSaleListedPriceCentsPerHead`, `:2531-2545`), so new 380 kg feeders are sold at the old heavy weight with no feed conversion → cash/NAV mint. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- **Wave-1 feeder defaults — resolved (source-verified):** `buyLivestock` stamps a valid `daysSinceBirth = 180` (not a caller birth year) and `avgWeightKg = FEEDLOT_PURCHASE_WEIGHT_KG = 380`; `livestock-growth.ts:44` and `registry-livestock-sales.ts:1963-1971,2236,2231-2233` confirm. No invalid birth year or invented heavy animal on the first purchase.
