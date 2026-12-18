# Stage 01 — Identity, catalog and acquisition

**Verdict: fully functional for acquisition; partial for growth identity (SHEEP-01).**

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Catalog id is `sheep`, display name `Sheep`, units `8-80`, purchase 25,000¢/head, 147 d gestation, products lamb/wool/manure, 2 kg feed, 5 L water, 1 kg manure/head/day | source-verified | `src/farmbench/catalog/data/animals/animals.json:78-94` |
| `parseAnimalCatalog` rejects duplicate animal ids and manure facilities referencing unknown species | source-verified | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` |
| Buy-side cap `sheep: 80` mirrors the engine `HERD_HOUSING_CAPS.sheep = 80` | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1636-1645`; `src/farmbench/engine/livestock-constants.ts:55-64` |
| Minimum flock is 8 (`HERD_MIN_CAPACITY_CAPS.sheep = 8`) and is checked before anything else | source-verified | `registry-livestock-sales.ts:1653-1658, 1841-1853` |
| Species cap is checked unconditionally before the housing-structure headroom | source-verified | `registry-livestock-sales.ts:1881-1897` |
| Purchase debits `livestock` (and `inventory` for starter feed) and credits `cash`; cash is read back from the ledger | source-verified | `registry-livestock-sales.ts:2131-2148, 2370-2374` |
| An unfunded purchase returns `INSUFFICIENT_FUNDS` with an enabling tool before any ledger post | source-verified | `registry-livestock-sales.ts:2024-2036` |
| Herd ids come from a persisted high-water mark (`herdIdHighWater`) | source-verified | `registry-livestock-sales.ts#allocateHerdId` |
| `createLivestockSystem` is the live tick system (`name: 'livestock'`) driving `updateLivestock` | source-verified | `src/farmbench/engine/livestock.ts#createLivestockSystem` |
| Positive/negative purchase cases 8, 80, 1, 81 and structure bypass | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:74-129` |
| Genotype ids are unique after a multi-head purchase and pass invariants | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:286-316` |

## End-to-end trace

- **Exposed.** `buy_livestock` is registered at order 81.1 in `src/farmbench/tools/livestock/livestock.ts:103-150`, domain `livestock`, phase `M/A/E`, with a closed `inputSchema` (`species` union over `ANIMAL_IDS` minus `bees`, `head` integer ≥ 1, optional `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred`). `manage_livestock` (order 81) is prerequisite-gated on the `livestock` domain; `buy_livestock` itself is visible without a herd, which is what lets an agent start.
- **Reachable.** No hidden state: `buyLivestock` resolves the species row from the catalog, rejects `bees`, requires a safe positive integer head, enforces min 8 and cap 80, and checks cash before mutating.
- **Executed.** Handler `buyLivestock` (`registry-livestock-sales.ts:1812`) → ledger `postLedgerEntry` → herd row created or existing herd increased (head, feed reserve, water reserve, value) → movement record appended (`kind: 'purchase'`) → genetics records appended per head → optional forecast-only parturition row.
- **Effective.** Head and value are persisted on `HerdState`; cash goes through the ledger and `finance.cashCents` is re-derived from the posted balance.
- **Observable and recoverable.** Rejections are specific and non-destructive: `UNKNOWN_SPECIES`, `VALIDATION_ERROR`, `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (with `enablingTool: borrow_operating_line`), `UNKNOWN_ID` for an unknown facility.
- **Settled and durable.** Herd id high-water is persisted so ids survive herd removal; the invariant hub validates herd reserves, health and sow bounds (`src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`).
- **Repeatable and economical.** A second purchase adds head to the same existing herd (shared herd state), so repeated purchases are supported.

## Findings

### SHEEP-01 (High) — the sheep herd never ages and never grows at the herd level

Evidence (**source-verified**):

- `buyLivestock` derives `ageDays` only from a catalog `purchase_age_days`, an `adult` flag, a layer/broiler curve maturity, or the feedlot weight path. The sheep catalog row has none of these, so a sheep purchase carries **no** `daysSinceBirth` (`registry-livestock-sales.ts:1947-1983`).
- The Night tick advances `daysSinceBirth` only when it already exists: `night && herd.daysSinceBirth !== undefined ? min(10_000, herd.daysSinceBirth + 1) : herd.daysSinceBirth` (`src/farmbench/engine/livestock-tick.ts:1037-1040`). A bought sheep flock therefore stays ageless for the whole run.
- Aggregate gain is capped by `cohortGrowthPotentialKg`, which returns `0` when either `COHORT_DAILY_GAIN_KG` or `COHORT_MARKET_WEIGHT_KG` lacks the species (`src/farmbench/engine/livestock-health.ts:324-338`). Neither table has a `sheep` entry (`livestock-health.ts:279-306`), so `gainKg = min(feedGainKg, 0) * discipline.gainMultiplier = 0` in `finalizeHerdTick` (`livestock-tick.ts:549-563`).
- The calibrated sheep curve is otherwise fully published: birth 4, wean 25, market 55, mature 80 kg, 150 d, FCR 5 (`src/farmbench/engine/livestock-growth.ts:113-124`), and `CALIBRATED_START_WEIGHT_KG.sheep` is the 25 kg wean weight (`livestock.ts:71-84`). The live herd thus sits at 25 kg and never reaches the 55 kg market weight.

Consequences: the 150-day lamb growth phase, the 2,190-day lifespan cull (`cullClassForHerd` aged branch), and the 240-day breeding age gate (Stage 06) are all unreachable through the live clock. Per-head individual rows do grow through `advanceAnimalsGrowth`, but the cohort roll-up never writes `herd.avgWeightKg` back (`src/farmbench/engine/livestock-detail-tick.ts:600-665`), so the herd average and every age-based rule stay inert. Weight can only move through an explicit weigh session, not through feeding.

Fix: give sheep a live age at purchase (a catalog `purchase_age_days` or the wean age from the growth curve), and add `sheep` to `COHORT_DAILY_GAIN_KG` and `COHORT_MARKET_WEIGHT_KG` (or have `cohortGrowthPotentialKg` fall back to `dailyGainCeilingKg`/the species curve). Positive scenario: buy 8 sheep, feed a complete ration for 150 days, average weight rises toward 55 kg and the herd reaches a `prime` cull class. Negative scenario: a herd with no age stamp is rejected or explicitly seeded at wean age, never silently treated as mature.
