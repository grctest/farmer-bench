# Stage 1 — Orientation

`get_genetics`, `get_herd_status`, `get_advanced_reproduction_status`; EPDs,
pedigree depth, selection goals, inbreeding, replacement pressure, breeding
state, protocol/transfer records, and paging.

## Verdict

**Partially functional** (source-verified; not runtime-probed).

- The three read tools exist and are provider-visible.
- `get_herd_status` and `get_advanced_reproduction_status` expose the expected
  breeding/reproduction state.
- `get_genetics` has a **broken provider schema** (F-BG-01): nopaging `cursor` and
  `sires`/`dams` typed as `number`.
- On the canonical opening state (one layer herd, no breeding herd) `get_genetics`
  itself returns `VALIDATION_ERROR`, so the orientation tool cannot orient the
  persona until it buys a breeding herd (F-BG-11).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — single registry entry | Pass | `advanced-systems.ts#advancedSystemsToolEntries` contains `geneticsTool` (`get_genetics`), `foundation.ts#PLACEHOLDER_TOOLS` has `get_herd_status`, `advanced-reproduction.ts#advancedReproductionToolEntries` has `get_advanced_reproduction_status`; `registry.ts#TOOL_BY_NAME` throws on duplicates | source-verified |
| Exposed — schema admits every argument | **Fail** (`get_genetics`) | `advanced-systems.ts#geneticsTool.inputSchema` (`additionalProperties:false`, no `cursor`/`cullRate`/`mortalityRate`/`growthRate`; `sires`/`dams` `type:number`). `validateToolArgs` rejects `cursor` and array `sires`/`dams` | source-verified |
| Reachable — availability predicate | Pass (with note) | `get_herd_status` / `get_genetics` / `get_advanced_reproduction_status` are phase `*`; `get_genetics` is not livestock-gated (`registry.ts#LIVESTOCK_ONLY_TOOLS`), `get_herd_status` too | source-verified |
| Executed — handler mutates/reads correct state | Pass for reads | `getGeneticsStatus` reads `state.genetics`; `herdStatus` reads `state.livestock`/`state.scheduled`; advanced status reads `advancedReproduction` | source-verified |
| Effective — EPDs, pedigree depth, goals, inbreeding, replacement | Partial | `get_genetics` returns `goal`, `pedigreeDepthCap`, `replacementRate/TargetHead/Due`, `recommendations[].inbreedingPct`, ledger page. Per-record `inbreedingCoefficient`/`epds` appear in `ledger` | source-verified |
| Effective — breeding state, protocol/transfer records | Pass | `get_herd_status` returns `breeding{status,daysBred}`, `calvingDate`, `calvingDue`; `get_advanced_reproduction_status` returns `protocols`, `transfers`, `pending`, paging | source-verified |
| Observable — disclosure & next tool | Partial | `get_advanced_reproduction_status` returns `pending` count but no protocol catalogue (F-BG-04). `get_genetics` returns `VALIDATION_ERROR {reason:'genetics requires sire and dam candidates'}` on a layer-only opening, which misdescribes the actual prerequisite (buy a breedable herd) | source-verified |
| Settled/durable | Pass (read-only) | All three are `readOnly:true`; no ledger posting | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool/action | `get_genetics` (`domain: genetics`, `phase: *`, `readOnly:true`) → `getGeneticsStatus` |
| Exact schema | `advanced-systems.ts#geneticsTool` — properties: `action`, `herdId`/`herd_id`, `sires:number`, `dams:number`, `epds:boolean`, `ancestors:boolean`, `maxPairs:number`, `limit:number`; no `cursor`; `additionalProperties:false` |
| Registration | `advancedSystemsToolEntries` → `TOOL_REGISTRY`; `providerVisibleTools` includes it (no `placeholder`/`agentSafe:false`) |
| Availability | phase `*`; no `available`/prerequisite predicate; not in `LIVESTOCK_ONLY_TOOLS` |
| Handler | `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus` (re-exported by `registry-livestock.ts`) |
| Engine read | `geneticsStatusForHerd` (filters ledger by `herdId`), `ledgerBreedingCandidates`, `selectMatings`, `replacementTargetForHerd` |
| Night caller | none (read) |
| Persisted state | `state.genetics.records`, `state.livestock` |
| Invariants | `invariants-advanced-systems.ts#assertGenetics` (bounded ≤400, unique ids, valid fields) |
| Observation/alert | `observe.ts#buildObservation`; `advancedReproductionAlerts` merged in `observe-views.ts` (~7619) with `enablingTool: 'get_advanced_reproduction_status'` |
| Ledger/NAV | no postings |
| Exact source symbols | `getGeneticsStatus`, `geneticsStatusForHerd`, `herdStatus` (foundation.ts), `advancedReproductionAlerts` |

`get_herd_status` trace: `foundation.ts#herdStatus` (line ~315) → returns
`housing`, `feedReserveKg`, `waterReserveL`, `withdrawal{...}`,
`breeding{status,daysBred}`, `calvingDate`, `calvingDue`, `health`, etc.;
`detail=cohort|individual` pages with `cursor`/`limit` (cap 25).
`get_advanced_reproduction_status` trace:
`registry/advanced-reproduction.ts` → `advancedReproductionAlerts`; returns
`herds[].protocols`, `herds[].transfers`, `total`, `cursor`, `limit`,
`nextCursor`, `pending`.

## Notes and gaps

- `get_genetics` cannot page (`cursor` rejected) and cannot receive candidate
  arrays. Its `sires`/`dams` properties are typed `number` and therefore
  contradict `parseBreedingCandidates`, which expects arrays of candidate
  objects (F-BG-01).
- On a fresh opening (`scenario.ts#LIVESTOCK` = one `layer` herd) `get_genetics`
  reads `state.livestock[0]` (the layer), gets no breedable ledger candidates
  and returns `VALIDATION_ERROR`. The agent must `buy_livestock` a breeding
  species first; the error does not say so (F-BG-11).
- No runtime probe was run; see [verification.md](verification.md).
