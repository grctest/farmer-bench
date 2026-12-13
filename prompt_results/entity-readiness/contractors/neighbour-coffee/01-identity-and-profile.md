# Stage 1 - Identity and published profile

Verdict: **Fully functional** (source-verified).

## Claim under test

`PUBLISHED_ADVICE_SOURCES` loads `neighbour_coffee` (Neighbour coffee, kind `neighbour`,
accuracy 0.55, bias 0.08, 1-day lag, 0.25 owner-hours, 0 cents), `adviceSource` resolves it,
and `get_advice` publishes its id, kind, accuracy, bias, lag and owner hours from state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Exactly one `neighbour_coffee` row | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (lines 54-64; entry 55-64) | source-verified |
| Published profile is 0.55 / 0.08 / 1 day / 0.25 h / 0c | same entry: `accuracy: 0.55` (58), `bias: 0.08` (59), `costCents: 0` (60), `lagDays: 1` (61), `ownerHours: 0.25` (62), `sellsRecommendation: false` (63) | source-verified |
| Kind is `neighbour` | entry line 57; union member at line 15 | source-verified |
| Lookup resolves by id and rejects unknown ids | `src/farmbench/engine/info-network.ts#adviceSource` (138-146) | source-verified |
| Tool publishes id/kind/accuracy/bias/lag/owner-hours | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`: `sources` projection 361-377 (`id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours`, `conflictOfInterest`) | source-verified |
| Read response repeats the source terms | same file 729-772: `sourceId`, `kind`, `ownerHours`, `accuracy`, `bias`, `conflictOfInterest`; `lagDays`/`publishedLagDays` at 750-751 when a signal is staged | source-verified |
| No second registration / no shadow entry | `get_advice` registered once via `infoAdviceToolEntries` in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (import 55, spread 144); duplicate names throw at 838-846 | source-verified |
| Phase/domain correct | tool entry 238-240: `domain: 'observe'`, `phase: '*'` | source-verified |

## Trace

- Public tool/action: `get_advice` (`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, order 54).
- Schema: hand-written closed `inputSchema` (246-270, `additionalProperties: false`) accepting
  `source`/`sourceId`/`source_id`, `topic`, `crop_id`, `signalRef`, `adviceReadId`/`read_id`.
- Availability: no `available` predicate and no `prerequisite`, so `availableToolsForState`
  (`src/farmbench/tools/registry.ts#availableToolsForState`) offers it in every phase.
- Handler: the `invoke` closure at 273-802.
- Ledger/NAV: no cash movement for this source (stage 2); no inventory.

## Notes

The published profile in `info-network.ts` matches the prompt exactly. The prompt's
identity claim is fully satisfied: one registry entry, no placeholder, provider-visible
(`providerVisibleTools` excludes only `placeholder: true` tools), and the profile is surfaced
from the source table rather than caller input.
