# Stage 5 — No calving branch; second batch, invariants and NAV

**Claim under test:** `breedable` must not create a calving path for feedlot stock; a second batch holds invariants and NAV.

## Evidence matrix

| Claim | Current source symbol | Evidence class | Gate(s) |
|---|---|---|---|
| `breedable('feedlot') = null` | `src/farmbench/engine/advanced-reproduction.ts#breedable:128-134` | source-verified | Effective |
| `breedingSpeciesForHerd('feedlot') = null` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#breedingSpeciesForHerd:1664-1678` | source-verified | Effective |
| `herdBreedingSpecies('feedlot') = null` | `src/farmbench/engine/livestock-breeding.ts#herdBreedingSpecies:387-401` | source-verified | Effective |
| Breed / sync / embryo actions refuse feedlot with `FEEDLOT_NOT_BREEDABLE` | `src/farmbench/engine/livestock-breeding.ts#FEEDLOT_NOT_BREEDABLE:46`; `advanced-reproduction.ts:168-173,244,378-385` | source-verified | Executed |
| Legacy bred feedlot state normalized to open at Night; no calves minted | `livestock-breeding.ts#advanceHerdGestation:258-269` | source-verified | Executed, Settled |
| Feedlot excluded from weanable cohort / premium path (latent entries) | `src/farmbench/engine/livestock-growth.ts#weanEligibility:303-313`, `#weanedSaleProductId:269-284`; `registry-livestock-followups.ts#weanFollowup:1507-1518` | source-verified | Effective (FL-04 Low) |
| Second batch adds head/value/reserve but **not** a weight blend | `registry-livestock-sales.ts#buyLivestock:2153-2196` (`:2179-2182`) | source-verified | Repeatable, Settled (FL-05 Critical) |
| Value-conserving head removal; NAV/scoring reads livestock value and weaned premium | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue:203-241`, `#totalWeanedHeadPremiumCents:316-322`; `src/farmbench/engine/scoring.ts:801` | source-verified | Settled |
| Night invariant hub validates livestock seams | `lat.md/simulation.md#Farm state and invariants`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified (doc-linked) | Settled |

## Complete end-to-end trace

- **Public tool / exact schema:** `manage_livestock action=breed`, `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`, `manage_livestock action=wean|wean_calves`, `manage_livestock action=parturition (assist)`, `buy_livestock` (restock), `get_observation`, `get_nav_breakdown`. Actions/args are admitted by the one registry entry per tool (`livestock.ts:88-102`, `advanced-reproduction` group in `tool-catalog.md`); no shadow registrations found.
- **Registration & availability predicate:** breeding/sync tools are in `registry.ts#LIVESTOCK_ONLY_TOOLS:1041-1051` and require the livestock domain (active after stage 1); they are provider-visible and refuse feedlot inside the handler with a specific code, not by hiding the tool.
- **Handler:** breed/assisted-reproduction paths call `breedable`/`herdBreedingSpecies`; `weanFollowup` (`:1494-1590`) hard-refuses feedlot at `:1507-1518`; `buyLivestock` restock branch (`:2153-2196`) merges the second batch into the existing herd.
- **Engine mutation:** no herd `breeding` object is written for a feedlot purchase (`register-livestock-sales.ts:2240-2248` only when `breedingApplied && breedingSpecies !== null`, which is false for feedlot). `advanceHerdGestation` (`:258-269`) resets a legacy `bred` feedlot to `open` at Night and never writes a `litterAccumulator`/calving. Second batch: `head + head`, `feedReserve* + starter`, `valueCents + costCents`, `avgWeightKg` **only if undefined** (`:2179-2182`).
- **Scheduler / Night caller:** `advanceHerdGestation` runs on Night from `advanceHerdForTick`; no calving branch runs for feedlot. Night invariant gate checks livestock values after the merge.
- **Persisted state & invariants:** `HerdState.breeding` absent/open for feedlot; `WEAN_MIN_AGE_DAYS.feedlot = 180` and `weanedHeadPremiumCents('feedlot', ·)` exist but are unreachable; book value conserved by `removeHeadAndValue` invariant (`:233-241`).
- **Observation / alert:** `get_advanced_reproduction_status` / `cohortStatus` show no breeding state for feedlot; refusals `FEEDLOT_NOT_BREEDABLE`, `WEAN_NOT_READY` with `reason: 'feedlot finishing stock is not a calf cohort'` are specific and non-destructive.
- **Ledger / NAV settlement:** purchase posts livestock/inventory debit and cash credit (`buyLivestock:2131-2148`); sale posts cash vs book value (`livestockSaleBookValueEntries`); scoring reads herd value and total weaned premium once (`scoring.ts:801`). With FL-05, the second batch's book value is correct but its **sale price** uses the heavy average, so realized cash/NAV exceed the economic basis.
- **Exact source symbol (owners):** `src/farmbench/engine/advanced-reproduction.ts#breedable`; `src/farmbench/engine/livestock-breeding.ts#herdBreedingSpecies, advanceHerdGestation, FEEDLOT_NOT_BREEDABLE`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.

## Gate verdict

| Gate | Verdict |
|---|---|
| Exposed | Pass — no phantom calving tool; refusal codes are registered |
| Reachable | Pass — breeding tools present but correctly refuse feedlot |
| Executed | Pass — no `breeding`/calving mutation for feedlot; legacy state normalized |
| Effective | Pass — no calving branch; NAV has no feedlot calf asset |
| Observable and recoverable | Pass — specific refusal codes, no destructive side effects |
| Settled and durable | **Fail for restock** — FL-05: second batch inherits a stale heavy average; invariants still pass but value is overstated |
| Repeatable and economical | Second batch is reachable but economically corrupting (FL-05); terminal-state profitability not re-probed |

## Findings touching this stage

- **FL-05 (Critical, new):** second batch onto an existing feedlot herd does not blend `avgWeightKg` — the restock path breaks the "second batch holds invariants and NAV" claim as an economic matter even though state invariants still pass.
- **FL-04 (Low, still open):** `WEAN_MIN_AGE_DAYS['feedlot'] = 180` and `weanedHeadPremiumCents('feedlot', head)` are dead for feedlot because `weanFollowup` hard-blocks it and `weanedSaleProductId('feedlot')` returns null. No money can be minted through this path; it is schema/helper drift.

## Resolved since prior audit

- **F103-01 / no calving branch — resolved (source-verified):** `breedable('feedlot') = null` (`advanced-reproduction.ts:128-134`), `breedingSpeciesForHerd('feedlot') = null` (`registry-livestock-sales.ts:1664-1678`), `herdBreedingSpecies('feedlot') = null` (`livestock-breeding.ts:387-401`), and explicit `FEEDLOT_NOT_BREEDABLE` on breed/sync/embryo (`advanced-reproduction.ts:168-173,378-385`). Not open findings.
