# Stage 1 — Identity and published profile

## Stage verdict

**Fully functional.** `extension_bulletin` is a published, resolveable source and `get_advice` publishes every profile field from state. Its accuracy/bias also feed a consultation second-opinion confidence.

## Persona question

Can an agent discover the exact source identity and its published accuracy/bias/lag/owner-hours/kind before paying? Are those numbers state-derived or caller-forged?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice` `source`/`sourceId`/`source_id`; schema keys `input-schema-fallbacks.json` `tools.get_advice` and `input-schema-fallbacks.ts:75-91,709-728` | source-verified |
| Registration / availability predicate | single `infoAdviceToolEntries` entry `info-advice.ts:201-212`, `phase:'*'`, `domain:'observe'`; assembled once `registry.ts:135`, uniqueness asserted `registry.ts:452-462` | source-verified |
| Handler | `sources` map `info-advice.ts:286-302`; `adviceSource` resolve `:324-333`; reply fields `:553-589` | source-verified |
| Engine mutation | none in this stage (read-only disclosure) | source-verified |
| Scheduler / Night caller | consultation second-opinion consumer `consultation.ts:957-972` | source-verified |
| Persisted state + invariants | `AdviceSource` interface `info-network.ts:23-43` | source-verified |
| Observation / alert | `advisorAdvice` no-source report lists `sources` `:303-322` | source-verified |
| Ledger / NAV settlement | n/a | source-verified |
| Exact source symbols | `PUBLISHED_ADVICE_SOURCES`, `adviceSource`, `AdviceSourceKind`, `infoAdviceToolEntries` | source-verified |

## Full trace

**Published profile.** `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:53-134`) contains exactly one `extension_bulletin` entry at `:64-73`: `kind:'extension'`, `accuracy:0.78`, `bias:0.02`, `costCents:0`, `lagDays:3`, `ownerHours:0.25`, `sellsRecommendation:false`. `adviceSource()` (`:137-145`) finds by id and throws `RangeError` on unknown. No second entry or shadow registration exists.

**Exposed.** `get_advice` is registered once via `infoAdviceToolEntries` (`info-advice.ts:201-212`, `registry.ts:135`); `TOOL_REGISTRY` throws on duplicate names (`registry.ts:452-462`). It is phase `*` and domain `observe`, with no `available`/`prerequisite` predicate, so `availableToolsForState` (`registry.ts:519-538`) offers it in every normal phase. `providerVisibleTools` (`:541-543`) and `exportToolSchemas` (`:607-665`) include it (not a placeholder).

**Published from state, not caller.** The no-source report maps every source to `{id, kind, accuracy, bias, costCents, lagDays, ownerHours, conflictOfInterest, coveredBySubscription}` (`info-advice.ts:286-302`). A source read returns `sourceId, kind, accuracy, bias, lagDays, publishedLagDays, ownerHours, conflictOfInterest` (`:553-576`). No `accuracy`/`lagDays` argument is read by the handler; `adviceSource` is the only authority (`:324-326`). A caller-forged `accuracy` is ignored (it is not even in the provider-facing key set; see stage 7).

**Cross-consumer (source-verified).** `consultation.ts:957-972` (`secondOpinion` confidence path) calls `adviceSource('extension_bulletin')` and uses `source.accuracy - source.bias` (0.78 − 0.02 = 0.76) with a seeded `consult.reliability` draw to publish a bounded confidence. This is a second live consumer of the published profile, not a state mutation of the advice source loop; the consultation loop itself is out of scope.

## Positive and negative regression scenarios

- **Positive:** With a fixed seed, `get_advice` with no source returns a `sources` array containing exactly one `extension_bulletin` with all seven published fields matching the table; `adviceSource('extension_bulletin')` returns that object; the second-opinion confidence derives from 0.76.
- **Negative:** Passing `accuracy:0.99, lagDays:0, ownerHours:0` alongside `source=extension_bulletin` must not change the published fields (assert 0.78/3/0.25); removing the table entry must make `adviceSource` throw and `get_advice` return `UNKNOWN_ID`.

## Stage findings

None. Historical lineage: the sibling `market-analyst` pack (format reference only) covers the same single-registration property; current status **source-verified**.
