# Stage 1 — Orientation (get_genetics, get_herd_status, get_advanced_reproduction_status)

**Stage verdict:** Partially functional. All three reads are registered, provider-visible, state-derived and non-mutating; but the provider-facing `get_genetics` schema exposes only 10 identity/paging keys (no `sires`/`dams`/`maxPairs`), and the central mutation tool `manage_livestock` (used in stage 2) omits `herd_id`. Evidence: source-verified + committed-artifact.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (reads) | `get_genetics` registered once: `src/farmbench/tools/registry/advanced-systems.ts#geneticsTool` (order 116, domain `genetics`, phase `*`, `readOnly: true`); `get_advanced_reproduction_status` registered once in `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` (order 94.92, phase `*`, `readOnly: true`); `get_herd_status` via `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (non-placeholder, provider-visible). **source-verified** |
| Exposed (schema) | Partial | Commit artifact `docs/reference/tools/genetics.json` shows `get_genetics` with 10 properties (`herd_id`, `cursor`, `limit`, `from_day`, `to_day`, `year_index`, `zone_id`, `guardianHerdId`, `guardian_herd_id`, `structure_id`); `get_advanced_reproduction_status` has 8 (`cursor`, `limit`, `protocol_id`, `from_day`, `to_day`, `year_index`, `zone_id`, `dry_run`) — no herd filter/paging of protocol detail. `get_herd_status` declares `herd_id`, `detail`, `cursor`, `limit`. **committed-artifact** |
| Reachable | Pass | Reads are phase `*`; `get_advanced_reproduction_status` is not in `LIVESTOCK_ONLY_TOOLS`, so it also renders on a no-herd farm (empty result). `get_genetics`/`get_herd_status` require only a herd id or default to `state.livestock[0]` (`registry-livestock-depth.ts#getGeneticsStatus` lines 916–923). **source-verified** |
| Executed | Pass | Handlers are pure reads through `getGeneticsStatus`, foundation `invokeE2`, and `advancedReproductionToolEntries` invoke; no state mutation. **source-verified** |
| Effective | Pass | Returns ledger-derived records (`livestock-cohorts.ts#geneticsStatusForHerd`), selection goals (`DEFAULT_SELECTION_GOALS`), recommendations, replacement pressure, pedigree cap 4, advanced-reproduction protocols/transfers and pending count (`advancedReproductionAlerts`). **source-verified** |
| Observable/recoverable | Pass | `advancedReproductionAlerts` emits `enablingTool: 'get_advanced_reproduction_status'` for pending timed AI (fixed since prior audit — BG-16). **source-verified / historical** |
| Settled/durable | N/A (reads) | No money/state written. |
| Repeatable/economical | Pass | Reads are idempotent by construction. |

## Complete trace

- **Public tool / action / schema:** `get_genetics` (no `action` read; provider keys above); `get_herd_status(herd_id, detail, cursor, limit)`; `get_advanced_reproduction_status` (read-only).
- **Registration / availability:** `TOOL_REGISTRY` assembled in `registry.ts` (line 211 spreads `advancedReproductionToolEntries`); `providerVisibleTools` admits non-placeholder tools (`registry.ts#isAgentAdmitted`); `availableToolsForState` filters by phase and `LIVESTOCK_ONLY_TOOLS` (`registry.ts#availableToolsForState`, lines 1041–1078). `get_herd_status` detail capped at 25 rows per call per tool-catalog doc. **source-verified**
- **Handler:** `registry-livestock-depth.ts#getGeneticsStatus` (lines 911–993); `advanced-reproduction.ts#advancedReproductionAlerts` (484–528); foundation read group for `get_herd_status`.
- **Engine mutation:** none. `getGeneticsStatus` calls `matingRecommendations`, `geneticsStatusForHerd`, `replacementTargetForHerd`; the status tool maps herds' `advancedReproduction` seams.
- **Scheduler / Night caller:** none for these reads. Live reproduction state is written by `advanced-reproduction.ts#advanceReproductionNight` (see stage 4).
- **Persisted state / invariants:** reads consume `state.genetics.records`, `herd.advancedReproduction.protocols|transfers`, `herd.breeding`, `herd.daysSinceBirth`, `herd.conditionScore`. `state/invariants-extra.ts#assertAdvancedReproduction` (lines 652–674) checks protocol/transfer field validity; `assertStateInvariants` is called on tick (`engine/tick.ts#117`) and dispatcher commit (`runner/dispatcher.ts#1620`). **source-verified**
- **Observation / alert:** pending timed-AI alerts from `advancedReproductionAlerts` reach `buildObservation` (documented in `lat.md/tools.md`); enabling tool fixed to `get_advanced_reproduction_status`.
- **Ledger / NAV settlement:** none (orientation only).
- **Evidence class:** source-verified for all symbol traces; committed-artifact for the exported tool schemas.

## Notes

- `getGeneticsStatus` validates `cullRate`/`mortalityRate`/`growthRate` overrides in `[0,1]` and defaults them from `DEFAULT_REPLACEMENT_RATES` (`registry-livestock-depth.ts#getGeneticsStatus`, lines 924–948); these are read-only projection assumptions, not settlement inputs, matching `lat.md/livestock-systems.md`'s live-vs-advisory split. **source-verified**
- Paging: `cursor`/`limit` (default 50, capped 200) with `ledgerCursor` (lines 962–983). This is sound for the 400-record ledger cap. **source-verified**
- The `get_advanced_reproduction_status` detail list is unfiltered/unpaged; with many herds this is a bounded payload equal to herd count, not a blocking defect (BG-L2, Low).
