# Step 3 — Name booleans as predicates

Prompt §3.3 asks that flags read as sentences (`is*`/`has*`/`can*`) or be extracted into a named predicate helper.

## Proposed (text only; not applied)

| File / line | Current | Proposed | Evidence |
|---|---|---|---|
| `runner/dispatcher.ts:619` `envelope` | `ok: boolean` | `isSuccess: boolean` | The parameter selects the `{ ok: true, ...fields }` vs `{ ok: false, ...fields, data: … }` arm at :647-649. `isSuccess` makes call sites read as a predicate; the emitted field name `ok` is part of the wire contract and must **not** change. |
| `engine/coop-system.ts:562` `coopOpportunityRelevance` | `active: boolean` | `isDomainActive: boolean` | Function returns 25 when true and `BASELINE_OPPORTUNITY_RELEVANCE` otherwise; the flag means "is the co-op/contract/diversified domain active", not generic activity. |
| `engine/coop-system.ts:568` `diversifiedObservationBlock` | return field `active: boolean` | leave unchanged | It is an agent-visible observation field; renaming it would change the observation schema and likely prompts/goldens. |

## Already good — do not rename

- `runner/dispatcher.ts#isSuccessfulEnvelope` (:353) and `#isFailedEnvelope` (:360): predicate-named type guards.
- `runner/dispatcher.ts:629` `phaseClosing: roundsLeft > 0 && roundsLeft <= 1`: derived boolean predicate with a meaningful name.
- `engine/run-config.ts#isCanonicalStandardConfig`, `#isForbiddenImport` (`scripts/check-architecture.ts:93`), `#isEventActive` (`engine/events.ts`): predicate-named.
- `active-domains.ts:43`, `clock.ts:15` (`interactive`), `contractor-capacity.ts:278` (`locked`): field names that are already adjectival predicates; changing them would affect state/observation shapes.

## Rationale

The two proposed names are internal parameters only. Renaming them cannot change `ToolEnvelope`'s `ok` field, tool result codes, state shape, canonical hashing or golden fixtures. A full rename would update every call site of `envelope(...)` and `coopOpportunityRelevance(...)` in the same pass (see [step-5-complete-the-rename.md](step-5-complete-the-rename.md)).
