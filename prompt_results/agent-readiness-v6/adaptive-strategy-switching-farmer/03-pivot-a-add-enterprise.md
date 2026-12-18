# Stage 3 — Pivot A: add an enterprise

**Header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not re-probed.

**Stage verdict: Functional (source-verified).** All three named entry points are
registered once, are reachable without hidden state, mutate real state, activate
the right domain, and are advanced by a system that is always present in the
session system set. The exit half of the apiary pivot is a different story and
is audited in Stage 5 (AS-01).

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_bees action=establish` | `apiaryToolEntries` (`tools/livestock/apiary.ts`), order 82, apiary domain, phase `M/A/E` | `manageBees` → `manageBeesCore` (`tools/livestock/registry-livestock-bees.ts`) | Appends a colony, allocates `B-<n>` from `allocateColonyId`, stores `apiaryColonyHighWater` | Invariant `assertApiaryContracts` + livestock validators; `miteLevel` 0..1, `placementFactor` 0..2 | `get_apiary_quality`, `manage_bees action=inspect`, observation gains `apiary` domain | Debit `apiary`, credit `cash` for `hive_value_cents` | source-verified | Exposed / Executed |
| Reachable | `manage_bees establish` | No `prerequisite`, no `available` predicate, no dry-run-only gate | `manageBeesCore` checks catalog apiary rules, `max_colonies`, cash | No herd or apiary required first | Opening `apiary: []`; first establish passes | `INSUFFICIENT_FUNDS` names `borrow_operating_line`; `CAPACITY_EXCEEDED` names `maxColonies` | Cash ≥ hive value | source-verified | Reachable |
| Effective | `manage_bees establish` | — | `createApiarySystem` (`engine/bees.ts`) is in the apiary tick slot whenever the catalog apiary option exists | Apiary system runs each phase in its canonical slot (`CANONICAL_SYSTEM_ORDER` has `apiary` between `livestock` and `aquaculture`) | `activeDomains` adds `apiary` and `bees` as soon as `state.apiary.length > 0` | Observation `domains`/`capabilities` update on the next read | Colony value enters the apiary NAV bucket | source-verified | Effective |
| Exposed / Reachable | `buy_livestock` | `livestockToolEntries` (`tools/livestock/livestock.ts`), order 81.1, livestock domain, `M/A/E`; hand-written TypeBox schema with species enum excluding `bees` | `buyLivestock` (`tools/livestock/registry-livestock-sales.ts`) | Adds/merges herd records, stamps `herdIdHighWater`, posts cash and livestock value, adds 3-day starter feed/water | `assertLivestock` (non-negative reserves, health 0..100, sow cap), `HERD_HOUSING_CAPS`/`HERD_CAPACITY_CAPS`, housing occupancy | `get_herd_status`, observation herd rows | Balanced ledger entry; herd value enters livestock NAV | source-verified | Effective |
| Reachable | `buy_livestock` | Not in `LIVESTOCK_ONLY_TOOLS` (`tools/registry.ts`) | `buyLivestock` | Opening already has `H-001` (60 layers), so the livestock domain is active anyway | Species cap checked before any ledger write | `HOUSING_CAP_EXCEEDED` / `WORKING_DOG_LIMIT_EXCEEDED` | Cash gate | source-verified | Reachable |
| Exposed / Reachable | `manage_poultry action=register` | `poultryToolEntries` (`tools/registry/poultry.ts`), livestock domain, `M/A/E`; closed schema with action-specific `allOf` branches | `registerPoultryCycle` (`engine/poultry.ts`) | Writes the optional `poultryCycle` seam on a layer/broiler herd | `assertPoultryState`; incubator batches capped at 12, pipeline-only cap | `poultryNextActions` merged into observation | No direct cash | source-verified | Effective with an existing flock |
| Observable / Recoverable | all three | Envelope carries `stateHash`, `navCents`, `roundsUsed/Left` | Dispatcher commits only the returned state | Rejection leaves state unchanged | `assertDomainCapabilities` runs at `createRun`, not per tick | Codes are specific (`UNKNOWN_SPECIES`, `VALIDATION_ERROR`, `CAPACITY_EXCEEDED`) | No silent mint | source-verified | Functional |

## Trace

1. **Bee pivot.** From the standard opening `state.apiary` is empty, so
   `activeDomains` does not include `apiary`/`bees`. `manage_bees` has no
   prerequisite, so `establish` is callable immediately. The handler requires
   the apiary catalog (present in every session through
   `createSession → catalogSystemOptions`/`apiary`), checks colony capacity and
   cash, allocates a monotonic colony id, posts `apiary`/`cash`, and returns a
   state with one colony. On the next `get_observation`, `domains` contains
   `apiary` and `bees`; on the next tick, `createApiarySystem` (assembled in
   `createStandardSystems` whenever the apiary catalog option exists) advances
   the colony.
2. **Livestock pivot.** `buy_livestock` has no domain prerequisite and is not in
   the livestock-only gate, so it can create the first herd even on a farm with
   none. It validates the species, minimum batch, species cap and optional
   housing headroom before any cash moves, then adds the herd and starter
   reserves. Because the livestock system is always assembled, a new species is
   simulated on the next phase.
3. **Poultry lifecycle.** `manage_poultry register` needs an existing layer or
   broiler herd (the opening has layers). It opts that flock into the hatchery
   seam without changing head-count purchasing; the Night hatchery and layer
   programs are part of the livestock tick.
4. **System set stays fixed.** `standardSystemNames` and `CANONICAL_SYSTEM_ORDER`
   do not change when an enterprise is added: `livestock`, `apiary` and
   `aquaculture` slots are present for the whole run because the catalog supplies
   their options. `assertSameSystemSet` therefore still compares the same set;
   a new domain advances inside its fixed slot, exactly as required.
5. **Recovery.** Every rejection is a domain code with unchanged state. The
   apiary can be re-established after disposal because the high-water mark
   prevents id reuse; livestock can be re-bought.

## Stage findings

None in the add direction. Two downstream defects matter to this pivot and are
filed elsewhere:

- **AS-01 (Critical)** retiring the apiary corrupts contracts (Stage 5).
- **AS-03 (High)** removing the last herd removes the product outlets (Stage 5).
