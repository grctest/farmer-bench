# Findings and fixes — gate

Counts: Critical 0, High 1, Medium 3, Low 5.
Counts after enhancement pass: Critical 0, High 1, Medium 3, Low 6 (new: NEW-01).

---

## F-01 (High) — Inventory capacity is not enforced at registration

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:708` (`addInfrastructureAsset`) vs `:2952` (`assertInfrastructureState`) and `src/farmbench/engine/state/invariants.ts:200`.
- **Re-verified:** `addInfrastructureAsset` still checks only kind, duplicate id and repair cost (`infrastructure-assets.ts:719-731`); the `MAX_INFRASTRUCTURE_ASSETS` bound is enforced only in `assertInfrastructureState` (`:2950-2954`). The registration handler has no count pre-check (`registry/infrastructure.ts:123-203`). (source-verified)
- **Why it matters:** `MAX_INFRASTRUCTURE_ASSETS = 100` (`:280`) is asserted only by the invariant. A 101st registration succeeds, debits 100,000c and appends the gate; a later invariant sweep throws a `TypeError`, i.e. a harness fault after money moved. Rubric classes a harness crash as Critical; rated High because it needs 100 prior registrations.
- **Exact fix:** in `addInfrastructureAsset`, reject when `assets.length >= MAX_INFRASTRUCTURE_ASSETS` (throw `RangeError`, mapped to `VALIDATION_ERROR` at `registry/infrastructure.ts:197-203`). Optionally validate `input.dueDay` in `[1,365]` there too.
- **Positive regression:** 100 assets register successfully and the invariant passes.
- **Negative regression:** with 100 assets, #101 returns `VALIDATION_ERROR`, cash unchanged, count 100, invariant passes.

---

## F-02 (Medium) — Persisted general field derate has no live reader

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-service.ts:227-288` writes `field.infrastructureServiceFactor`; no consumer exists in `src/` (grep `infrastructureServiceFactor` hits only `infrastructure-service.ts` and status-tool reads). The only read field factor is `field.drainage.assetServiceFactor` (`tile-drainage.ts:194`), populated from `DRAINAGE_ASSET_KINDS` (`infrastructure-service.ts:180-185`).
- **Re-verified:** `applyInfrastructureServiceDerates` still only writes `field.infrastructureServiceFactor` (`infrastructure-service.ts:259-288`); a repo-wide grep for `.infrastructureServiceFactor` finds only that writer, and `fieldInfrastructureServiceFactor` is called only from it (`:227,265`). `get_drainage_status` still reports `drainage.assetServiceFactor` only (`registry/infrastructure.ts:926`). The prompt's "service no longer depends only on tile drainage" note is therefore not borne out for the persisted general factor. (source-verified)
- **Why it matters:** `gate` is not a drainage kind, so a failed/degraded gate changes no crop or drainage variable. The claim that service "no longer depends only on tile drainage" is not borne out; the general factor is dead persisted state.
- **Exact fix:** either read `field.infrastructureServiceFactor` in the agronomy/drainage coefficient path (e.g. in `tile-drainage.ts` beside `assetServiceFactor`), or remove the general factor from `INFRASTRUCTURE_SERVICE_DERATES`/persistence and correct the docs.
- **Positive regression:** a failed unscoped gate lowers the factor below 1 **and** the downstream coefficient changes.
- **Negative regression:** repair restores factor 1 and baseline coefficient; a farm with no assets stays bit-identical.

---

## F-03 (Medium) — Overdue-day arithmetic ignores the inspection day

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-service.ts:103-115`. `lastInspectedDay` (`infrastructure-assets.ts:191`) is persisted but unused; origin is year-only.
- **Re-verified:** `infrastructureOverdueDays` still derives its origin from `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex-1` and returns `max(0, (yearIndex-origin)*365 + day - dueDay)` (`infrastructure-service.ts:103-115`); `lastInspectedDay` is written by repair/inspection (`infrastructure-assets.ts:951-952,980-981`) but never read here. (source-verified)
- **Why it matters:** after a late inspection `overdueDays` stays non-zero for the rest of the year, and the `(yearIndex-origin)*365` term over-counts by the inspection day-of-year after the boundary. `get_infrastructure_status` and inspection risk both consume it. Night is only partly shielded by skipping assets inspected this year (`:3109`).
- **Exact fix:** compute from the absolute inspection ordinal, e.g. `elapsed = (yearIndex-originYear)*365 + day - originDay` (originDay from `lastInspectedDay`, 0 for legacy) and `overdue = max(0, elapsed - dueDay)`.
- **Positive regression:** inspect on day 200 → overdue is 0 (or the documented rolling value); it does not jump by 365 next year.
- **Negative regression:** a never-inspected asset still accrues overdue and Night risk; legacy assets keep prior behaviour.

---

## F-04 (Medium) — `construct_infrastructure` work order has no completion effect

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-orders.ts:407-432`; completion handles only `construct_structure` (`crop-operations.ts:1543-1546`, `crop-completion.ts:1679`); `applyInfrastructureConstruction` is called only from `registry/infrastructure.ts:294`.
- **Re-verified:** `construct_infrastructure` still appears only at work-order creation (`registry-work-orders.ts:428-432`) and in the repair tool's binding check (`registry/infrastructure.ts:276-278`); `applyInfrastructureConstruction` has no caller other than `registry/infrastructure.ts:294` (`infrastructure-assets.ts:1031`). (source-verified)
- **Why it matters:** after completing a construct order for a gate the asset is unchanged unless the agent makes a second `repair_infrastructure_asset` call with the order id - a partial mechanic with hidden follow-up.
- **Exact fix:** apply `construct_infrastructure` in the completion path (mirror the `construct_structure` branch), keeping `lastConstructWorkOrderId` idempotency.
- **Positive regression:** completing a bound order raises gate condition by exactly 10 (max 100) with no cash repair charge; re-apply is a no-op.
- **Negative regression:** unbound/incomplete order id → `PRECONDITION_FAILED`, condition unchanged, no ledger entry.

---

## F-05 (Low) — Pasture rejection names an action, not a tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/housing.ts:520` sets `enablingTool: 'repair_infrastructure'`; the tool is `repair_infrastructure_asset` (`registry/infrastructure.ts:250`); `repair_infrastructure` is only the action (`:252`).
- **Re-verified:** `validatePastureAssignment` still returns `PASTURE_ASSET_FAILED` with `enablingTool: 'repair_infrastructure'` (`housing.ts:515-521`), while the registered tool name is `repair_infrastructure_asset` (`registry/infrastructure.ts:250`). (source-verified)
- **Why it matters:** the hint points at a non-existent tool, adding recovery friction.
- **Exact fix:** use `'repair_infrastructure_asset'`.
- **Positive regression:** `assign_pasture` on a field with a failed gate returns `PASTURE_ASSET_FAILED` with the correct tool, and that tool clears the block.
- **Negative regression:** an unrelated failure does not block pasture via this path; code unchanged.

---

## F-06 (Low) — Weather damage under-reports asset write-down

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:1276-1279` (structures only) vs asset damage `:1321-1329`; notice text `:1357`.
- **Re-verified:** `writeDownCents` still accumulates only structure resale loss (`infrastructure-assets.ts:1274-1279`); the asset branch reduces `conditionPct` without adding a write-down (`:1321-1329`), yet the notice reports `writeDownCents` alongside the asset count (`:1357`). (source-verified)
- **Why it matters:** asset-only storm shows `0c write-down` although NAV (condition-priced) fell.
- **Exact fix:** add the asset condition loss valued at the registration basis (or NAV delta) to `writeDownCents`, or restrict the notice text to structures.
- **Positive regression:** storm damages only a gate → notice reports a positive write-down matching the NAV delta.
- **Negative regression:** no exposed assets → 0 and no NAV change.

---

## F-07 (Low) — Observation projection omits overdue days and enabling tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:1873-1882` projects only `id, kind, conditionPct, dueDay, failed`.
- **Re-verified:** the asset projection still exposes only `id, kind, conditionPct, dueDay, failed` (`observe-views.ts:1873-1881`); no `overdueDays` or `enablingTool`. (source-verified)
- **Why it matters:** an agent reading observations cannot see overdue days or the recovery tool, and recomputing overdue hits F-03.
- **Exact fix:** add `overdueDays` and `enablingTool` to the projection.
- **Positive regression:** an overdue gate shows `overdueDays > 0` and the inspect tool in both projection and status tool.
- **Negative regression:** a healthy gate shows `overdueDays: 0` and no enabling tool.

---

## F-08 (Low) — Registration schema admits arguments the handler ignores

- **Evidence class:** source-verified.
- **Where:** handler ignores `dueDay`/`conditionPct`/`repairCostCents` and echoes `ignoredArgs` (`registry/infrastructure.ts:187-191`); the generated schema admits them (`input-schema-fallbacks.json`).
- **Re-verified (partial):** the handler half is source-verified: it derives `conditionPct: 100`, `dueDay: infrastructureDueDay(kind)` and a 15% repair cost and echoes caller values in `ignoredArgs` (`registry/infrastructure.ts:170-191`). The schema half could not be re-checked in this pass: the fallback table is the minified `input-schema-fallbacks.json`, whose records exceed the available read/grep limits, and the TS override at `input-schema-fallbacks.ts:192` lists only `assetId`/`asset_id`/`kind`. (evidence class kept: source-verified for the handler; schema admission unverified)
- **Why it matters:** the provider contract permits silently discarded values (though it prevents due-day forgery).
- **Exact fix:** remove those keys from the tool schema or document them as accepted-but-ignored.
- **Positive regression:** `dueDay: 400` returns `OK`, dueDay stays 140, `ignoredArgs: ['dueDay']`.
- **Negative regression:** unknown keys are still rejected by `additionalProperties: false`.

---

## F-09 (Low) — Inspect schema lists `kind` that the handler ignores

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:193`; handler reads only `assetId` (`registry/infrastructure.ts:218`).
- **Re-verified:** the fallback override still lists `kind` for `inspect_infrastructure_asset` (`input-schema-fallbacks.ts:193`), while the handler reads only `assetId` (`registry/infrastructure.ts:216-218`). (source-verified)
- **Why it matters:** schema/handler drift; a caller may assume `kind` filters or is required.
- **Exact fix:** drop `kind` from this tool's fallback or use it as an optional consistency check.
- **Positive regression:** `{assetId, kind:'gate'}` succeeds.
- **Negative regression:** a mismatched `kind` is either rejected (if implemented) or resolved by `assetId` only, never by caller kind.

---

## New findings (enhancement pass)

## NEW-01 (Low) — Registration tool description contradicts the handler's accepted kinds and arguments

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:117-122` vs the handler at `:123-203` and `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:161-175`).
- **Why it matters:** the description says "Register a ditch, culvert, lane or field-entrance asset with condition, annual due day and repair cost", but the handler accepts every registered kind (including `gate`, `fence`, `barn`, `well`, `generator`, `flower_cooler`) and silently replaces caller `conditionPct`, `dueDay` and `repairCostCents` (`:170-191`). An agent auditing a gate is told the tool is not for gates and that it can set a due day it cannot set, which is discovery friction and a misleading capability claim.
- **Exact fix:** rewrite the description to name the full accepted kind set (or "any registered infrastructure kind") and state that condition starts at 100 and due day/repair cost are engine-derived; keep `ignoredArgs` echoing.
- **Positive regression:** `register_infrastructure_asset {kind:'gate'}` is discoverable from the description and returns `OK` with `dueDay: 140`, `conditionPct: 100`, `repairCostCents: 15000`.
- **Negative regression:** an unknown kind still returns `VALIDATION_ERROR` with the allowed list, and cash is unchanged.

---

## Enhancement pass summary

Re-derived every gate finding from current source (seed 42 setup unchanged; runtime not
re-probed).

| ID | Disposition | Note |
| --- | --- | --- |
| F-01 | Confirmed | Max-asset bound still invariant-only |
| F-02 | Confirmed | General field derate still has no downstream reader |
| F-03 | Confirmed | Overdue math still ignores `lastInspectedDay` |
| F-04 | Confirmed | `construct_infrastructure` still has no completion effect |
| F-05 | Confirmed | Pasture hint still names the action, not the tool |
| F-06 | Confirmed | Asset storm loss still omitted from reported write-down |
| F-07 | Confirmed | Asset projection still omits overdue/enabling tool |
| F-08 | Confirmed (handler half) | Schema-admission half not re-checkable in this pass |
| F-09 | Confirmed | Inspect fallback still lists ignored `kind` |
| NEW-01 | New (Low) | Registration description contradicts accepted kinds/args |

Counts: **confirmed 9, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 1.**
Verdict unchanged (Partially functional; economics not verifiable).
