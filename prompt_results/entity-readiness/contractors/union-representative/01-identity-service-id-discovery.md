# Stage 1 - Identity, service ID and discovery (`union_rep`)

**Stage question (section 3.1):** verify the `union_rep` entry in `SPECIALISTS` carries topic `labour`, a 5,000c fee, the fastest 1-day reply lag, accuracy 0.80, bias 0.06, and that `consultationToolEntries` plus `exportToolSchemas` expose the standard request exactly once. Check the ID is not aliased to another specialist and that fee, lag and topic are visible before committing.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1` (the only ruleset); opening scenario `buildStartingState(loadCatalogBundle())` (standard difficulty, full observability, no perturbation); horizon 365 days / 1,460 ticks. Source-only audit: runtime was **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | One `SPECIALISTS.union_rep` entry | `src/farmbench/engine/consultation.ts#SPECIALISTS` (`union_rep` at :77-84): `costCents 5_000`, `lagDays 1`, `accuracy 0.8`, `bias 0.06`, `conflict false`, label "Union representative" | source-verified |
| Exposed | Labour topic only | `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` (:160-169) maps `union_rep: ['labour']`; `requestConsultation` rejects any other topic with `VALIDATION_ERROR` + `field: 'topic'` (:386-398) | source-verified |
| Exposed | Cheapest and fastest | 5,000c is the minimum of {5k,12k,15k,20k,25k,30k}; 1 day is the minimum of {1,2,2,3,5,6} in the same object | source-verified |
| Exposed | Standard request once | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` has one `manage_consultation` entry (:63) and one direct `consult_union_rep` entry (:361); `TOOL_BY_NAME` throws on duplicates (`src/farmbench/tools/registry.ts#TOOL_REGISTRY` :844-917) | source-verified |
| Exposed | Provider-visible schema | `src/farmbench/tools/registry.ts#providerVisibleTools` (:968-970) and `#exportToolSchemas` (:1157-1171) include every admitted registry tool; `consult_union_rep` declares `additionalProperties: false` with `brief`, `question`, `requestKey`, `key`, `letterId` and an `anyOf` requiring brief or question (`registry/consultation.ts` :365-375) | source-verified |
| Exposed | No cross-specialist alias | `CONSULTATION_TOOL_ALIASES` only maps `request_consultation -> manage_consultation` (`registry/consultation.ts` :32-34); `consult_union_rep` hardcodes `'union_rep'`/`'labour'` (:382-389) | source-verified |
| Reachable | Phase/domain | Both entries are `domain: 'observe'`, `phase: 'M/A/E'`; no `available` predicate or prerequisite, so `availableToolsForState` admits them in interactive phases (`registry.ts` :1054-1088) | source-verified |
| Reachable | Fee/lag/topic visible pre-commit | `manage_consultation action=status` returns the whole `SPECIALISTS` table with `costCents`, `lagDays`, `accuracy`, `bias`, `conflict`, `topics` (`registry/consultation.ts` :226-237); the tool descriptions also publish "5000c, 1-day lag ... labour topic only" (:165, :377) | source-verified |
| Executed | Real handler | `consult_union_rep.invoke` calls `requestConsultation(state,'union_rep','labour',...)` (`registry/consultation.ts` :378-410); `manage_consultation action=request` calls the same function (:174-209) | source-verified |
| Effective | Identity affects the result | `record.specialistId/topic/costCents` come from the handler arguments and `SPECIALISTS[specialistId]`, never from a caller label (`consultation.ts` :463-522) | source-verified |
| Observable | Record and alert identity | `consultationAlerts` publishes `specialistId`, `specialistLabel`, `topic`, `arrivalDay`, `costCents`, caps (`consultation.ts` :1432-1462); `observe-views.ts` folds them into alerts (:5061) | source-verified |
| Settled | Fee is the catalog fee | `assertConsultationState` requires `request.costCents === SPECIALISTS[id].costCents` for non-vet specialists (`invariants-extra.ts` :1587-1592) | source-verified |

## Complete trace

1. **Public tool / exact schema.** `consult_union_rep` (`registry/consultation.ts` :358-412), input schema `{brief?, question?, requestKey?, key?, letterId?}` with `anyOf: [required brief, required question]`, `additionalProperties: false`. The general path is `manage_consultation` (:59-357) with `action|verb` and, for `action=request`, `specialistId|specialist_id`, `topic|subject`, `brief|question` enforced by `allOf` (:87-162). The `request_consultation` alias reuses the canonical schema (:427-444).
2. **Registration and availability predicate.** `orderedTools` includes `consultationToolEntries` (`registry.ts` :149); the alias is added through `consultationAliasToolEntries` (:949). `TOOL_REGISTRY` sorts by order (92.6, 92.61, 92.65) and freezes the name index. No `available` predicate; phase `M/A/E` only (`isToolAvailableInPhase`, `registry-types.ts` :152-161). Night is rejected at the dispatcher (`dispatcher.ts` :1242-1262).
3. **Dispatcher.** `invokeToolCore` (`dispatcher.ts` :1084) resolves `findTool(name)` (:1002-1006), rejects unknown/non-admitted (:1149-1176), phase (:1178-1192), night (:1242-1262), then normalizes keys (`normalizeToolArgKeys`) and validates the declared schema plus the unsupported-arg policy (`validateToolArgs`, :1361-1381; `tool-validation.ts` :252-327).
4. **Handler.** `consult_union_rep.invoke` reads brief/question and requestKey/key/letterId via `stringArgAny` and calls `requestConsultation` (`registry/consultation.ts` :378-389).
5. **Engine mutation.** `requestConsultation` validates specialist, topic scope, brief length, dedupe keys, annual caps, cash, arrival, retention, then appends one `ConsultationRecord` and posts one balanced ledger entry (professional_fees debit / cash credit) (`consultation.ts` :367-586).
6. **Scheduler / Night caller.** None at booking. `advanceConsultationNight` is called only by `createFinanceSystem` in the Night slot (`finance-system.ts` :184) with `completedClock` (`tick.ts` :94-97), i.e. on the night-to-morning tick.
7. **Persisted state and invariants.** `state.extendedSystems.consultations.requests` (augmentation at `consultation.ts` :264-273); `assertConsultationState` (`invariants-extra.ts` :1565-1648) is called from the hub (`invariants.ts` :198) and therefore from `runTick`/`endPhase` (`tick.ts` :116-118; `facade.ts` :329-335) and from the dispatcher after every mutation (`dispatcher.ts` :1618-1639).
8. **Observation / alert.** `consultationAlerts` (`consultation.ts` :1422-1521) -> `observe-views.ts` :5061 -> `buildObservation`.
9. **Ledger / NAV.** `postLedgerEntry` (`ledger.ts` :150-266) posts the fee; `finance.cashCents` is set from `accountBalanceCents(ledger,'cash')` (`consultation.ts` :540-547); NAV reads cash (`scoring.ts#scoreFarmRun` :1291; `#computeNav` :1032).
10. **Exact source symbols.** `SPECIALISTS`, `SPECIALIST_TOPICS`, `consultationToolEntries`, `consultationAliasToolEntries`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `invokeToolCore`, `requestConsultation`, `advanceConsultationNight`, `consultationAlerts`, `assertConsultationState`.

## Reality vs intent

The identity is real and singular: one catalog entry, one topic, the lowest fee and the shortest lag, and the request is provider-visible through both `manage_consultation` and the direct `consult_union_rep` tool. There is no shadow or placeholder registration and no alias to another specialist. The only drift is on the discovery periphery: the generated fallback key table advertises arguments the closed `consult_union_rep` schema rejects, `letterId` names a mail workflow that no longer exists in the registry, `consult_union_rep` is absent from the information-domain priority set used to protect discovery tools from the 200-name prompt slice, and the error envelope of the direct tool drops the underlying request data (UR-09).

## Findings

- **UR-09 (Low)** - `consult_union_rep` discovery/schema drift. See `findings-and-fixes.md`.

## Stage verdict

**Pass.** Exposed identity, topic, fee, lag, accuracy and bias are real, unique and provider-visible; runtime reachability is source-derived, not re-probed.
