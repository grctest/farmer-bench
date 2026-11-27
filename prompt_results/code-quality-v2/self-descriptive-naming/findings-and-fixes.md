# Findings and fixes — self-descriptive naming (analysis only)

Severity-ranked from current source on 2026-11-27. No identifier was renamed; all fixes are proposals for a later, separately authorized pass. No public API name is proposed for change.

| ID | Severity | Finding |
|---|---|---|
| N-01 | Medium | `runner/dispatcher.ts#envelope` has a bare boolean param `ok` (:619) that controls the success/failure arm at :647-649. |
| N-02 | Medium | `engine/coop-system.ts#coopOpportunityRelevance` has a generic `active` flag (:562) whose real meaning is "domain active". |
| N-03 | Low | `catalog/loader.ts#catalogFingerprint` local `info` (:156) hides an `fs.Stats` object used only for `mtimeMs`/`size`. |
| N-04 | Low | `runner/dispatcher.ts` has 39 `result`/`data`/`value` locals; e.g. `stripUndefinedValues.value` (:779) and `invokeTool.then.result` (:841) are ambiguous. |
| N-05 | Info | All prompt-named effect/predicate functions are already well named; renaming them would be churn and risk API/golden drift. |

## N-01 — Medium — `ok` flag in `envelope`

**Evidence (source-verified).** `src/farmbench/runner/dispatcher.ts:619-649`: `function envelope<TData>(session, ok: boolean, code: string, data: TData)`; the tail is `return ok ? { ok: true, ...fields } : { ok: false, ...fields, data: data as TData & ToolFailureData };`

**Fix (proposed).** Rename the parameter to `isSuccess` everywhere inside `envelope`. Keep the emitted `ok` field name unchanged — it is part of the `ToolEnvelope` wire contract consumed by agents and tests. Update all internal call sites in `dispatcher.ts` in the same pass.

## N-02 — Medium — `active` param in co-op relevance

**Evidence (source-verified).** `src/farmbench/engine/coop-system.ts:561-563`: `export function coopOpportunityRelevance(active: boolean): number { return active ? 25 : BASELINE_OPPORTUNITY_RELEVANCE; }`; the JSDoc says "before a co-op/contract/diversified domain is active."

**Fix (proposed).** Rename the parameter to `isDomainActive` and update all call sites (search whole tree first, since the function is exported). Do **not** rename the `active` field returned by `diversifiedObservationBlock` (:568) — that field is an agent-visible observation shape.

## N-03 — Low — `info` in catalog fingerprint

**Evidence (source-verified).** `src/farmbench/catalog/loader.ts:150-158`: `const info = await stat(...)` then `parts.push(\`${file}:${info.mtimeMs}:${info.size}\`)`.

**Fix (proposed).** Rename to `fileStat`. Behavior, fingerprint input and canonical hash are unchanged.

## N-04 — Low — generic locals in dispatcher

**Evidence (source-verified).** AST scan found 39 vague names in `runner/dispatcher.ts`; examples: `stripUndefinedValues(value)` at :779 recursively traverses a tree root and children; `invokeTool(...).then((result) => …)` at :841 holds a `ToolEnvelope`.

**Fix (proposed).** Rename `stripUndefinedValues`'s parameter to `input`; rename the :841 local to `invocationResult`. Do not bulk-rename all 39 — many are short-lived callback parameters where the surrounding expression already states the role, and a broad rename would add diff noise without clarity.

## N-05 — Info — do-not-rename set

**Evidence.** `scoreFarmRun` (:968), `assertStateInvariants`, `buildObservation` (:1179), `navSnapshot` (:372), `isSuccessfulEnvelope` (:353), `isFailedEnvelope` (:360) all state effect or predicate. `src/farmbench/api-manifest.json` fingerprints runtime exports; public renames would require `api:check`, barrel updates and `lat.md/` link updates.

**Fix.** None. Keep these names.

## Blockers

- `bun` missing → `bun run types`, `bun run lint`, `bun run check`, golden and reference-year checks not executed. `tsc --noEmit` and `biome check` were run instead and passed.
- No runtime probe of golden hashes or reference year was performed; invariance is argued from the absence of value/order changes, not measured.
