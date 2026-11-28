# Findings and fixes — self-descriptive naming (analysis only)

Severity-ranked from current source on 2026-11-28. No identifier was renamed; all fixes are proposals for a later, separately authorized pass. No public API name is proposed for change.

| ID | Severity | Status | Finding |
|---|---|---|---|
| N-01 | Medium | Open | `runner/dispatcher.ts#envelope` has bare boolean param `ok` (`:619`) controlling the success/failure arm. |
| N-02 | Medium | Open | `engine/coop-system.ts#coopOpportunityRelevance` has generic `active` flag (`:562`) meaning "domain active". |
| N-03 | Low | Open | `catalog/loader.ts#catalogFingerprint` local `info` (`:164`) hides an `fs.Stats` used only for mtime/size. |
| N-04 | Low | Open | `runner/dispatcher.ts` has 39 `result`/`data`/`value` locals; `:779` `value` and `:841` `result` are ambiguous. |
| N-05 | Info | Open by design | All prompt-named effect/predicate functions are already well named. |

## Previously reported, now fixed

None. All four prior naming findings reproduce unchanged in current source. The deferred-work note (`lat.md/code-quality-improvements.md:50`) confirms the API/persistence-boundary renames were not landed. [source-verified / committed-artifact]

## N-01 — Medium — `ok` flag

**Evidence [source-verified].** `dispatcher.ts:619-623` `function envelope<TData>(session, ok: boolean, code, data)`; tail selects `{ ok: true, … }` vs `{ ok: false, … }`.

**Fix (proposed).** Rename to `isSuccess` inside `envelope` only. Keep the emitted `ok` field (wire contract). Update internal call sites in the same pass.

## N-02 — Medium — `active` param

**Evidence [source-verified].** `coop-system.ts:561-563` `coopOpportunityRelevance(active: boolean)`; JSDoc: "before a co-op/contract/diversified domain is active."

**Fix (proposed).** Rename to `isDomainActive`, update all call sites (exported). Do not rename the `active` field returned by `diversifiedObservationBlock` (`:578`).

## N-03 — Low — `info` in fingerprint

**Evidence [source-verified].** `loader.ts:164-165` `const info = await stat(...)` → `${file}:${info.mtimeMs}:${info.size}`.

**Fix (proposed).** Rename to `fileStat`; fingerprint input and hash unchanged.

## N-04 — Low — generic locals

**Evidence [source-verified].** 39 vague names in `dispatcher.ts`; `stripUndefinedValues(value)` at `:779`, `.then((result)…)` at `:841`.

**Fix (proposed).** Rename to `input` and `invocationResult` respectively. Do not bulk-rename all 39 — many are short-lived callback parameters where the expression states the role.

## N-05 — Info — do-not-rename set

**Evidence [source-verified].** `scoreFarmRun`, `assertStateInvariants`, `buildObservation`, `navSnapshot`, `isSuccessfulEnvelope`, `isFailedEnvelope` already state effect/predicate. **Fix:** none.
