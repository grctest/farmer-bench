# Stage 11 — Byproducts and hive value

Verdict: **Fully functional for the asset mechanics; Partially functional overall** because the ID generator used by splits is not shared with establish (HB-03). Findings: HB-03, HB-10, HB-11.

## Public tool/action and exact schema

`manage_bees action=split|establish|inspect` and `get_apiary_quality` (generated closed schemas). No manure-style byproduct tool for bees: the bee animal row's `daily_manure_kg_per_head: 0` (`catalog/data/animals/animals.json`) and the apiary facility `facility_apiary_yard` with `au_factor: 0` keep bees out of the manure economy — no fabricated stream exists.

## Registration and availability predicate

`manage_bees` sole registration (`tools/livestock/apiary.ts:41-53`), no state predicate; the apiary domain activates only when colonies exist (`active-domains.ts:16-18`).

## Handler

`establish` writes a new colony with a fresh monotonic `B-NNN` id via `nextColonyId` (`tools/livestock/registry-livestock-bees.ts:35-49,143-194`); `split` creates a daughter with its own population, honey, syrup, deficit and value (`registry-livestock-bees-actions.ts:931-1009`) gated by `isColonyReservedForPollination`, queenright, population ≥ 20,000, cap, treatment/withdrawal and a `colony-split` lot.

## Engine mutation

`nextColonyId` takes `max(parsed B-id sequence, extendedSystems.apiaryColonyHighWater) + 1` and updates the high-water mark. `split` instead uses `B-${state.apiary.length + 1}` (`:931`) and does **not** update the high-water mark; it only rejects if that id currently exists (`:932-941`). Winter loss removes colonies from `state.apiary` (`bees.ts:1273-1277`), so `length + 1` is not monotonic across a year boundary — HB-03.

## Scheduler / Night caller

Winter loss and survivor stamping happen at day 365 night (`bees.ts:1230-1291`); colony value is recomputed every tick from population, health and siting hazard (`:1198-1204`). Splits/establishments are immediate tool mutations.

## Persisted state and invariants

`assertStateInvariants` enforces unique apiary colony IDs (`invariants.ts:815`) and non-negative safe-integer sweeps including `apiary[].valueCents` and population (`:918-925`); `assertApiaryContracts` rejects contracts referencing absent colonies (`invariants-livestock.ts:449-459`). A duplicate id would fail the next tick's invariant; the split handler's existence check normally prevents the collision but blocks the valid split instead.

## Observation / alert

`manage_bees action=inspect` returns colony id, health, population, honey, mites, water and feed ETA (`registry-livestock-bees.ts:60-81`); `get_apiary_quality` reports per-colony state; the split alert names the enabling tool when `deriveSplitReady` is true (`bees.ts:714-721`, subject to HB-02).

## Ledger / NAV settlement

Establish debit 25,000¢ is a one-time capital outlay (`registry-livestock-bees.ts:161-177`); splits divide value rather than mint it (`registry-livestock-bees-actions.ts:968-1009`); `valueCents` is scored in the NAV `apiary` bucket (`scoring.ts:552`, haircut `:662`). The 20,000¢ initial asset mark (80% health) is HB-11.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Split/establish/inspect actions in one registered tool | source-verified |
| Reachable | Pass | Strength, cap and lot gates explicit | source-verified |
| Executed | Pass | Daughter record and value split persist | source-verified |
| Effective | Partial | New hive is real; id sequence is not shared across establish/split (HB-03) | source-verified |
| Observable + recoverable | Pass | Inspect/quality readouts; collision returns VALIDATION_ERROR | source-verified |
| Settled + durable | Pass | No value minting; invariant catches duplicates | source-verified |
| Repeatable + economical | Partial | Split after winter loss can be blocked by id reuse | source-verified |

## Findings

HB-03 (High), HB-10 (Low), HB-11 (Low). See `findings-and-fixes.md`.
