# Stage 1 — Orientation

**Stage verdict: Partially functional.** The three orientation reads are exposed and reachable, and together disclose breedable species, open/bred status, pending AI and transfer history. `get_advanced_reproduction_status` has no herd filter and returns every herd's raw seam (ARF-L2), so large farms create agent friction; it also does not publish a "next action" field (the enabling hint arrives through observation alerts instead).

## Public surface and exact schema

| Tool | Registry entry | Phase / domain | Exported schema (introspected current) | Evidence class |
|---|---|---|---|---|
| `get_advanced_reproduction_status` | `advancedReproductionToolEntries` order 94.92, `readOnly: true` | `*` / `livestock` | generated; props `cursor`, `days`, `dry_run`, `from_day`, `limit`, `protocol_id`, `to_day`, `year_index`, `zone_id`; **no `herd_id`** | source-verified (+ committed-artifact `docs/reference/tools/livestock-7.json`) |
| `get_herd_status` | `foundationToolEntries` (`foundation.ts#get_herd_status`), `detail=herd\|cohort\|individual`, `cursor`/`limit` (≤25) | `*` / `foundation` | hand-written/generated read surface; `herdId`, `detail`, `cursor`, `limit` | source-verified |
| `get_genetics` | `geneticsTool` order 116, `readOnly: true` → `getGeneticsStatus` | `*` / `genetics` | generated; includes `herdId`, `sireId`, `semenSku`, `donorId`, `recipientId`, `ageDays`, `daysBred` | source-verified |

## Complete trace

- **Registration / availability:** all three are spread once into `registry.ts#TOOL_REGISTRY` (line 211 for `advancedReproductionToolEntries`; assembled at 844, duplicate-index assertion at 907–913). `availableToolsForState` (1054) admits them in every phase; `get_advanced_reproduction_status` is a read and is not in `LIVESTOCK_ONLY_TOOLS` (1041–1051), so it does not require `hasDomain(state,'livestock')`. The two mutation tools are livestock-gated (stage 2/4).
- **Handler:** `advancedReproductionToolEntries[2].invoke` returns `{ herds: state.livestock.filter(h => h.advancedReproduction !== undefined).map(h => ({ herdId: h.id, ...h.advancedReproduction })), pending: advancedReproductionAlerts(state).length }`. `get_herd_status` projects each herd's care/breeding detail; `getGeneticsStatus` (`registry-livestock-depth.ts:911`) returns ledger records, mating recommendations and replacement projection for one herd.
- **Observation:** `observe-views.ts#buildObservationTail` (line 5056) spreads `advancedReproductionAlerts(state)` into observation alerts, which `observe.ts#buildObservation` (4013, tail at 4019) publishes. `herdDetailView` (`observe-views.ts:4042`) copies `breeding` (`4057`) and `calvingDue` (`4058`) so open/bred/days-bred are visible in `get_herd_status detail=cohort|individual`.
- **Persisted state / invariants:** `HerdState.advancedReproduction` holds `protocols` and `transfers`; the seam is bounded by `FOUNDATION_BOUNDS.maxSyncProtocols = 8` and validated by `invariants-extra.ts#assertExpansionState` (652–674, reached from `invariants.ts#assertStateInvariants` line 148).
- **Ledger / NAV:** read-only; no posting. NAV authority is `zone-observability.ts#livestockNavValueCents` (321), consumed by `scoring.ts#scoreFarmRun` (672–677).
- **Exact source symbols:** `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`; `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts`; `src/farmbench/engine/observe-views.ts#buildObservationTail`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | Exactly one entry per tool; phase `*` for all three; generated schemas introspected | Pass (status has no herd filter — ARF-L2) |
| Reachable | Available in every phase; `get_herd_status`/`get_genetics` need no livestock seam; status read needs no domain | Pass |
| Executed | Handlers are pure reads over `state.livestock`, genetics ledger and alerts | Pass |
| Effective | Breedable species via `breedable()`/`BREEDING_WINDOWS`; open/bred via `herd.breeding.status`; pending via alert count | Pass |
| Observable / recoverable | Alerts carry `enablingTool:'get_advanced_reproduction_status'`; detail views expose breeding/calvingDue | Pass |
| Settled / durable | Reads persist no state; underlying seam validated by invariant hub | Pass |
| Repeatable | Idempotent reads; no RNG or clock mutation | Pass (subject to ARF-L2) |

## Persona-specific notes

- Breedable species are only `dairy_cow`/`beef_cow_calf` (`cow`) and `sheep` (`ewe`) per `advanced-reproduction.ts#breedable` (128–134); feedlot is excluded. The opening layer flock cannot be synchronised, so the agent must first buy a breedable herd (`buy_livestock` → new `HerdState` with `healthPct:100` and no `daysSinceBirth`, which `isBreedingReady` defaults to `BREEDING_WINDOWS.minAgeDays`).
- `get_advanced_reproduction_status` reports `pending` as an integer count only; the per-protocol due/overdue message and enabling hint live in observation alerts and in the raw `protocols[].aiDay`/`aiYearIndex`/`completed`/`succeeded` fields (no human "next action" string). A schema-driven agent can still recover the next step from those fields plus the alert.
