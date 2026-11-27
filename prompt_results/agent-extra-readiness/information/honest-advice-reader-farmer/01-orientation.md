# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface published advice sources and the enabling `get_advice` tool before any request?

**Source-verified — yes.** `src/farmbench/engine/observe.ts#buildObservation` (lines 2365-2416) builds an `infoView` whenever `extendedSystems.infoNetwork` exists. It publishes `adviceReads` (with `expiresAt` and published terms via `publishedAdviceTerms`), `pendingAdvice` (with `signalRef`/`dueAt`), `coveredSourceIds`, `availableSubscriptions` and `enablingTool: 'get_advice'`. The read-side tool `src/farmbench/tools/registry/observe.ts#get_observation` (order 0) spreads `buildObservation` into its result, so this view is the first thing an agent sees.

A source-less `get_advice` call (`info-advice.ts:330-349`) also returns the full `sources` array derived from `PUBLISHED_ADVICE_SOURCES` with `id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours`, `conflictOfInterest` and `coveredBySubscription`, plus `adviceReads` and `enablingTool: 'get_advice'`.

Schema fallbacks advertise the argument aliases an agent needs: `src/farmbench/tools/input-schema-fallbacks.ts` has `get_advice: ['adviceReadId', 'read_id', 'signalRef']` (line 173) and `get_advice: ['sourceId', 'source_id', 'recommendationId']` (line 843); the tool's explicit `inputSchema` (`info-advice.ts:213-237`) covers `source`/`sourceId`/`source_id`, `topic`, `field_id`, `signalRef` and `adviceReadId`.

**Verdict:** functional. No finding.
