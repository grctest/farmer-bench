# 111 — Findings and fixes (ranked)

## F111-01 — High — Second-opinion reconciliation unreachable publicly; free single-source clearance remains (prompt still-open, CONFIRMED narrowed)
- Evidence: engine two-reply branch exists (`consultation.ts:1031-1069`) but public handler never passes `secondId` and schema lacks the field (`tools/registry/consultation.ts:43-60,277-284`); legacy branch stamps clearance from seeded `extension_bulletin` draw at cost 0 (`consultation.ts:1070-1102`); gate limited to agronomist/crop + nutritionist/nutrition (`:1020-1023`); `cleared` ignores suggestion agreement (`:1059-1062`).
- Exact fix: add `secondId`/`second_id` to `manage_consultation` inputSchema and pass `stringArgAny(input,'secondId','second_id')` into `resolveSecondOpinion(..., secondId)`; in engine, require secondId for `cleared=true` (legacy branch → `cleared:false` or a small fee), require `target.suggestion===second.suggestion` (or documented compatible pair), set `sourceId` from the two records in reconciled branch.
- Regression (+): two paid resolved replies (agreeing, ≥0.6) via public tool → `cleared:true`, `reconciled:true`. Regression (−): disagreeing suggestions → `cleared:false`, hold remains; no-secondId call → not cleared.

## F111-03 — High — Contract-review gate absent-neutral and missing on `sell_spot`
- Evidence: `contractReviewBlock` returns null with no review (`consultation.ts:1289-1290`); consumers are `sell_forage/sell_product/sell_direct` paths only; `sell_spot` file has no call (grep).
- Exact fix: decide policy in one place — if mandatory: `contractReviewBlock` returns `CONTRACT_REVIEW_REQUIRED` when no fresh review exists, and add the call to `sell_spot` handler before pricing; if advisory-hold: rename codes/docs/lat to say so and remove "requires review" claims.
- Regression (+, mandatory form): fresh blocked/stale/absent review → `sell_spot` blocked with enablingTool; fresh approved → sale settles. Regression (−): no-consultation legacy states in existing tests updated explicitly (policy change), other gates unaffected.

## F111-02 — Medium — `request_consultation` alias not session-visible (prompt still-open, CONFIRMED narrowed)
- Evidence: alias entries + `exportToolSchemas` inclusion (`registry.ts:851`) and `findTool` alias (`:694`) exist, but `TOOL_REGISTRY` spreads only `consultationToolEntries` (`registry.ts:147` area), so `providerVisibleTools` (= registry minus placeholders, `:771-773`) and `providerToolsForSession` name filter (`prompt.ts:1061-1068`) exclude it.
- Exact fix: spread `...consultationAliasToolEntries` into `TOOL_REGISTRY` assembly in `tools/registry.ts` (check name-uniqueness vs `manage_consultation` action field), or remove alias from `exportToolSchemas`.
- Regression (+): `providerToolsForSession` in morning phase includes `request_consultation`; invoking it books identically to `manage_consultation action=request`. Regression (−): no duplicate tool names in exported schemas.

## F111-04 — Medium — Union payroll gate absent-neutral; freshness boundary disagrees with contract gate
- Evidence: absent advice → null (`consultation.ts:1228-1229`); sole consumer `labor-payroll.ts:51`. Stale: union `now>=expiry` (`:1211`) vs contract inclusive `infoNotExpired` (`:1146-1152`).
- Exact fix: if mandatory, require fresh union advice before `pay_wages` (configurable by employment seam presence); unify stale predicate on `consultationIsFresh` for both gates.
- Regression (+): expiry-day union advice behaves identically at contract gate (fresh through expiry day). Regression (−): fresh ≥0.6 non-verify advice → wages proceed.

## F111-05 — Low — Cross-year replies rejected; brief quality purely length-graded
- Evidence: arrival-year guard rejects any next-year arrival (`consultation.ts:419-431`); `briefQuality=0.6+len/200` capped 1 (`:434`).
- Exact fix: drop/condition year guard on run horizon (pass horizon end), or disclose same-year-only in tool description; grade brief on topic/field tokens present, not raw length.
- Regression (+): day-364 booking with 6-day lag in 2-year run books, reply arrives year+1. Regression (−): booking beyond actual horizon still rejected.
