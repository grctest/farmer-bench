# Stage 1 — Identity and published profile

## Stage verdict

**Fully functional.** `neighbour_coffee` is a published, resolveable source and `get_advice` publishes every profile field from state.

## Persona question

Can an agent discover the exact source identity and its published accuracy/bias/lag/owner-hours/kind before paying? Are those numbers state-derived or caller-forged?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice` `source`/`sourceId`/`source_id`; schema keys in `input-schema-fallbacks.json` `tools.get_advice` and `input-schema-fallbacks.ts:75-91,709-728` | source-verified |
| Registration / availability predicate | single `infoAdviceToolEntries` entry `info-advice.ts:201-212`, `phase:'*'`, `domain:'observe'`; assembled once `registry.ts:135`, uniqueness asserted `registry.ts:452-462` | source-verified |
| Handler | `sources` map `info-advice.ts:286-302`; `adviceSource` resolve `:324-333`; reply fields `:553-589` | source-verified |
| Engine mutation | none in this stage (read-only disclosure) | source-verified |
| Scheduler / Night caller | n/a | source-verified |
| Persisted state + invariants | `AdviceSource` interface `info-network.ts:23-43` | source-verified |
| Observation / alert | `advisorAdvice` no-source report lists `sources` `:303-322` | source-verified |
| Ledger / NAV settlement | n/a | source-verified |
| Exact source symbols | `PUBLISHED_ADVICE_SOURCES`, `adviceSource`, `AdviceSourceKind`, `infoAdviceToolEntries` | source-verified |

## Full trace

**Published profile.** `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:53-134`) contains exactly one `neighbour_coffee` entry at `:54-63`: `kind:'neighbour'`, `accuracy:0.55`, `bias:0.08`, `costCents:0`, `lagDays:1`, `ownerHours:0.25`, `sellsRecommendation:false`. `adviceSource()` (`:137-145`) finds by id and throws `RangeError` on unknown. No second entry or shadow registration exists.

**Exposed.** `get_advice` is registered once via `infoAdviceToolEntries` (`info-advice.ts:201-212`, `registry.ts:135`); `TOOL_REGISTRY` throws on duplicate names (`registry.ts:452-462`). It is phase `*` and domain `observe`, with no `available`/`prerequisite` predicate, so `availableToolsForState` (`registry.ts:519-538`) offers it in every normal phase. `providerVisibleTools` (`:541-543`) and `exportToolSchemas` (`:607-665`) include it (not a placeholder).

**Published from state, not caller.** The no-source report maps every source to `{id, kind, accuracy, bias, costCents, lagDays, ownerHours, conflictOfInterest, coveredBySubscription}` (`info-advice.ts:286-302`). A source read returns `sourceId, kind, accuracy, bias, lagDays, publishedLagDays, ownerHours, conflictOfInterest` (`:553-576`). No `accuracy`/`lagDays` argument is read by the handler; `adviceSource` is the only authority (`:324-326`). A caller-forged `accuracy` is ignored (it is not even in the provider-facing key set; see stage 7).

**Cross-consumer (source-verified).** `rumourItem` defaults `sourceTag='neighbour_coffee'` (`info-network.ts:208-232`) and `seededBriefingRumours` (`:254-268`) tags the free morning rumours with this id. This is a published-identity consumer, not a state mutation.

## Positive and negative regression scenarios

- **Positive:** With a fixed seed, `get_advice` with no source returns a `sources` array containing exactly one `neighbour_coffee` with all seven published fields matching the table; `adviceSource('neighbour_coffee')` returns that object.
- **Negative:** Passing `accuracy:0.99, lagDays:0, ownerHours:0` alongside `source=neighbour_coffee` must not change the published fields (assert state-derived values remain 0.55/1/0.25); removing the table entry must make `adviceSource` throw and `get_advice` return `UNKNOWN_ID`.

## Stage findings

None. Historical lineage: the sibling `market-analyst` pack (format reference only) covers the same single-registration property; current status **source-verified**.
