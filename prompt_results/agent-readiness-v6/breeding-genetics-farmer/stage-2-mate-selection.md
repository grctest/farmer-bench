# Stage 2 — Mate selection (manage_livestock action=genetics|mating_plan, get_genetics)

**Stage verdict:** Not functional through the public provider surface. The index math and ceiling semantics are correctly implemented in the engine, but (a) `manage_livestock`'s exported schema omits `herd_id`/`herdId`, and (b) caller candidate arrays are parsed then quarantined and never evaluated, so on the layer-only opening (no banked sire record) both `genetics` and `mating_plan` return `VALIDATION_ERROR`. Evidence: source-verified + committed-artifact.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Fail (for the persona) | `manage_livestock` exported schema (commit artifact `docs/reference/tools/livestock.json`, 136 properties) has **no** `herd_id`/`herdId`, no `method`, no `sireId`, no `semenSku`. `mutationToolArgKeys` (`registry.ts#mutationToolArgKeys`, lines 392–412) narrows to words in the description; `livestock.ts#livestockToolEntries` description does not name those keys. `providers/prompt.ts#providerToolsForSession` (1070–1087) feeds `exportToolSchemas()` to the model. **source-verified + committed-artifact** → BG-C1 |
| Exposed (action) | Pass | `action` is in `manage_livestock`'s schema; `MANAGE_LIVESTOCK_ACTIONS` advertises `genetics`/`mating_plan` (depth registry). `get_genetics` is stage-1. **source-verified** |
| Reachable | Fail | `manageLivestock` resolves the herd with `stringArg(input, 'herdId')` only (`registry-livestock.ts#manageLivestock`, lines 258–260) and returns `UNKNOWN_ID` for every non-inspect action without it (line 321). No exported key can supply it. **source-verified** |
| Executed | Partial | Depth handler `manageLivestockDepth` lines 244–267 calls `matingRecommendations`; returns `VALIDATION_ERROR` when no recommendations. **source-verified** |
| Effective | Fail | `parseBreedingCandidates` (lines 1029–1068) builds candidates from catalog EPDs, but `ledgerBreedingCandidates` (`livestock-genetics.ts#ledgerBreedingCandidates`, lines 551–607) puts them in `hypotheticalSires/hypotheticalDams`; `matingRecommendations` (depth lines 995–1021) passes only ledger-derived `sires`/`dams` to `selectMatings`. Caller candidates are never evaluated. **source-verified** → BG-H3 |
| Observable/recoverable | Partial | Rejection is specific (`VALIDATION_ERROR`, reason 'genetics requires sire and dam candidates') but offers no enabling tool; the agent cannot discover it must first bank a sire via `breed` (whose schema also lacks `sireId`). **source-verified** |
| Settled/durable | N/A | Recommendations are read-only; they never mutate `herd.breeding` (confirmed: depth handler returns `state` unchanged). Matches `lat.md/livestock-systems.md`'s advisory split. **source-verified** |
| Repeatable/economical | Pass (math only) | Pure functions; no cost. |

## Complete trace

- **Public tool / action / schema:** `manage_livestock action=genetics|mating_plan` with optional `sires`/`dams`/`maxPairs` (the latter three are *not* in the exported `manage_livestock` schema; `get_genetics`'s exported schema also omits them); `get_genetics`.
- **Registration / availability:** `livestockToolEntries` order 81, domain `livestock`, phase `M/A/E`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'` (`livestock.ts` lines 89–101). `get_genetics` as in stage 1.
- **Handler:** `registry-livestock.ts#manageLivestock` → `registry-livestock-depth.ts#manageLivestockDepth` (lines 244–267) → `matingRecommendations` (995–1021) → `parseBreedingCandidates` (1029–1068) → `livestock-genetics.ts#ledgerBreedingCandidates` and `#selectMatings`.
- **Engine mutation:** none (advisory). `selectMatings` (`livestock-genetics.ts#selectMatings`, lines 294–352) ranks by `selectionIndex` (normalised weights, 233–249), rejects on `epdValue(progeny,'calving_ease') < minEase`, `inbreeding >= maxInbreeding` (line 326, ceiling default `DEFAULT_MAX_INBREEDING_PCT = 6.25`, line 15) and `dam.ageDays < 365 || dam.conditionScore < 2.5` (line 329). Pairwise coefficient is `pedigreeInbreedingPct` (464–475, depth cap 4) via `inbreedingForPair`.
- **Scheduler / Night caller:** none; recommendations never enter breeding state.
- **Persisted state / invariants:** candidates read from `state.genetics.records` filtered by `herdId` (`geneticsStatusForHerd`, `livestock-cohorts.ts#geneticsStatusForHerd` 1064–1079). Pedigree walks `sireId`/`damId` links (`pedigreeAncestors`, 431–461). No invariant on recommendation output.
- **Observation / alert:** none specific; no enabling tool offered on the empty-candidate rejection.
- **Ledger / NAV settlement:** none. `geneticsBookValueAdjustment` is a separate read used only by auction pricing (stage 5), not by recommendations.
- **Evidence class:** source-verified; exported schema shape also committed-artifact.

## Notes / correctness that does work

- Caller-forged EPDs are correctly discarded: `parseBreedingCandidates` reads EPDs only from `context.catalog.genetics.reference_animals` keyed by candidate id (lines 1034–1052), so a forged `epds` argument cannot move a recommendation. **source-verified**
- `selectionIndex` normalises absolute weights to sum 1 (line 242), and `expectedProgeny` is the mid-parent average (271–291). **source-verified**
- `inbreedingCoefficient` (255–268) caps at 25%; `pedigreeInbreedingPct` uses the published depth-4 base `100/2**4 = 6.25` and `shared * (base/2)`, so two shared ancestors reach the 6.25 ceiling and are rejected. **source-verified (source-derived arithmetic)**
- Low-severity semantic drift: `selectMatings` prefers a candidate's own recorded `inbreedingPct` over the pairwise `inbreedingForPair`/pedigree value (`sire.inbreedingPct ?? dam.inbreedingPct ?? ...`, lines 318–322). Ledger candidates never set `inbreedingPct`, so the tool path is unaffected, but the engine API can be fed a misleading coefficient (BG-L1).
