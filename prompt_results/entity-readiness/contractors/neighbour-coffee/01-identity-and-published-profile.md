# Stage 1 — Identity and published profile

Entity: `neighbour_coffee` (Neighbour coffee, accuracy 0.55, bias 0.08, 0¢,
1-day lag, 0.25 owner-hours, `sellsRecommendation: false`).

Evidence class for every claim on this page: **source-verified** (read from
`src/` on 2026-12-28; no runtime probe).

## Result

**Pass (source-verified).** `PUBLISHED_ADVICE_SOURCES` loads the source with the
exact published profile, `adviceSource` resolves it, and `get_advice` publishes
its id, kind, accuracy, bias, lag, owner-hours and conflict flag from the
constant table.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed once | pass | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` line 51 contains one `id: 'neighbour_coffee'` entry (lines 52-62); no duplicate id in the table |
| Schema admits read | pass | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` line 271 `name: 'get_advice'`; closed schema with `source`, `sourceId`, `source_id`, `topic`, `crop_id`, `adviceReadId`, `read_id`, `signalRef` |
| Registry uniqueness | pass | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` includes `infoAdviceToolEntries` once (line 145) and throws on duplicate names in `TOOL_BY_NAME` |
| Provider-visible | pass | `providerVisibleTools` / `exportToolSchemas` admit every non-placeholder, non-`agentSafe:false` tool; `get_advice` has neither flag; `INFORMATION_DOMAIN_TOOL_NAMES` includes it (providers/prompt.ts:372) |
| Resolvable | pass | `src/farmbench/engine/info-network.ts#adviceSource` (line 135) `find`s by id and throws `RangeError` on unknown; handler catches and returns `UNKNOWN_ID` with the id list |
| Profile published from state | pass | handler `sources` map (info-advice.ts ~line 385) emits `id, kind, accuracy, bias, costCents, lagDays, ownerHours, conflictOfInterest, coveredBySubscription` for all 8 sources |
| Profile in observation | partial | `src/farmbench/engine/observe.ts#buildObservation` `info.adviceSources` (line 5730) emits the same fields plus `biasScore`/`qualityMultiplier`, **but only once `extendedSystems.infoNetwork` exists** (`infoView` is undefined at opening state; see NC-10) |

## Published fields verified

`industry` constants at `info-network.ts`:

| Field | Value | Published in `get_advice` | Published in `info` slice |
|---|---|---|---|
| `id` | `neighbour_coffee` | yes (`sourceId`) | yes |
| `kind` | `neighbour` | yes | yes |
| `accuracy` | 0.55 | yes | yes |
| `bias` | 0.08 | yes | yes |
| `costCents` | 0 | yes (`costCents`/`publishedCostCents`) | yes |
| `lagDays` | 1 | yes (`lagDays`/`publishedLagDays`) | yes (`deliveredLagDays`) |
| `ownerHours` | 0.25 | yes | yes |
| `sellsRecommendation` | false | yes (`conflictOfInterest`) | yes (`sellsRecommendation`) |

## Call trace (source-verified)

1. `src/farmbench/tools/registry.ts#TOOL_REGISTRY` sorts `orderedTools`, which
   includes `infoAdviceToolEntries` (order 54) exactly once.
2. `providerVisibleTools()` / `exportToolSchemas()` admit the entry by
   `isAgentAdmitted` (not placeholder, not `agentSafe:false`).
3. `availableToolsForState(state, phase)` → `toolsForPhase(phase)` selects the
   tool because `phase: '*'` (`isToolAvailableInPhase`); no `available`
   predicate, no `prerequisite`.
4. `invokeTool` → `invokeToolCore` → `validateToolArgs` →
   `infoAdviceToolEntries[0].tool.invoke` reads
   `adviceSource(sourceId)` and emits the published profile.

## Cross-document check

- `lat.md/information-programs.md#Advice and rumours` states "Each of the eight
  sources in PUBLISHED_ADVICE_SOURCES publishes accuracy 0.55–0.9, bias
  0.01–0.2, a cents cost, a lag in days and a conflict flag" — matches the
  constant table.
- No `lat.md` or `tool-catalog.md` claim was found contradictory.

## Findings

None at this stage. Related: `NC-10` (profile absent from opening observation).

