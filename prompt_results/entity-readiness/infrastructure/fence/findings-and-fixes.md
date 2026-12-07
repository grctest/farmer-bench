# Findings and fixes — fence

Counts: Critical 0, High 1, Medium 3, Low 5.

---

## F-01 (High) — Inventory capacity is not enforced at registration

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:708` (`addInfrastructureAsset`) vs `:2952` (`assertInfrastructureState`) and `src/farmbench/engine/state/invariants.ts:200`.
- **Why it matters:** `MAX_INFRASTRUCTURE_ASSETS = 100` (`:280`) is checked only by the invariant. A 101st `register_infrastructure_asset` call succeeds, debits 100,000c, appends the asset, and only later does `assertStateInvariants` throw a `TypeError` ("bounded array") - a harness fault after money has moved. The rubric classes a harness crash as Critical; it is rated High because it needs 100 prior registrations.
- **Exact fix:** in `addInfrastructureAsset`, before building the asset, reject when `assets.length >= MAX_INFRASTRUCTURE_ASSETS` (throw `RangeError`, which the tool handler already maps to `VALIDATION_ERROR` at `registry/infrastructure.ts:197-203`). Optionally also validate `input.dueDay` in `[1,365]` here rather than relying on the invariant.
- **Positive regression:** register exactly 100 assets → all succeed; register #100 with a field id → invariant passes.
- **Negative regression:** with 100 assets present, register #101 → returns `VALIDATION_ERROR`, cash unchanged, asset count still 100, `assertInfrastructureState` still passes.

---

## F-02 (Medium) — Persisted general field derate has no live reader

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-service.ts:227-288` (`fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`) writes `field.infrastructureServiceFactor`; no consumer exists in `src/` (grep `infrastructureServiceFactor` returns only `infrastructure-service.ts` and status-tool reads). The only field service factor actually read is `field.drainage.assetServiceFactor` in `src/farmbench/engine/tile-drainage.ts:194`, populated only from `DRAINAGE_ASSET_KINDS` (`infrastructure-service.ts:180-185`).
- **Why it matters:** `fence` is not a drainage kind, so a failed/degraded fence changes no crop, drainage or agronomic variable. The prompt's note that service "no longer depends only on tile drainage" is not borne out: the general factor is written and never read. This is dead persisted state, not an implemented service loop.
- **Exact fix:** either (a) read `field.infrastructureServiceFactor` in the agronomy/drainage coefficient path (e.g. alongside `assetServiceFactor` in `tile-drainage.ts`) so the derate is consequential, or (b) if the intent is only theft/pasture for perimeter assets, remove the general factor from `INFRASTRUCTURE_SERVICE_DERATES`/persistence and correct the documentation. Do not leave a written-but-unread field.
- **Positive regression:** a failed unscoped fence lowers `field.infrastructureServiceFactor` below 1 **and** the agronomic coefficient actually reads it (assert the downstream coefficient changes).
- **Negative regression:** repairing the fence restores the factor to 1 and the coefficient returns to baseline; a farm with no infrastructure assets stays bit-identical.

---

## F-03 (Medium) — Overdue-day arithmetic ignores the inspection day

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-service.ts:103-115` (`infrastructureOverdueDays`). `lastInspectedDay` is persisted (`infrastructure-assets.ts:191`) but not used; origin is year-only.
- **Why it matters:** after a late inspection (e.g. day 200, dueDay 140) `overdueDays` stays 60 for the rest of the year, and at the next year boundary the `(yearIndex-origin)*365` term over-counts by the inspection day-of-year. `get_infrastructure_status` and `inspectInfrastructureAsset`'s risk both consume this number, so the agent sees "overdue" immediately after inspecting and faces inflated inspection risk. The Night pass is partly shielded only because it skips any asset inspected this year (`infrastructure-assets.ts:3109`).
- **Exact fix:** compute absolute days from `(lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex-1)` **and** `lastInspectedDay`, e.g. `elapsed = (yearIndex-originYear)*365 + day - originDay`, then `overdue = max(0, elapsed - dueDay)` (rolling), or `max(0, day - dueDay)` when the current year has an inspection (annual). Add `originDay` defaulting to 0 for legacy assets.
- **Positive regression:** inspect on day 200 → `overdueDays` is 0 (or the documented rolling value) immediately after; next year before the anniversary it does not jump by 365.
- **Negative regression:** a never-inspected asset registered in year 0 is still overdue and still accrues Night risk; legacy assets without a day stamp keep prior behaviour.

---

## F-04 (Medium) — `construct_infrastructure` work order has no completion effect

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-orders.ts:407-432` creates the effect; `src/farmbench/engine/crop-operations.ts:1543-1546` (and `crop-completion.ts:1679`) handle only `construct_structure`. `applyInfrastructureConstruction` (`infrastructure-assets.ts:1031`) is called only from `registry/infrastructure.ts:294`.
- **Why it matters:** an agent that starts and completes a construct order for a fence sees the order complete but the fence unchanged, unless it knows to make a second `repair_infrastructure_asset` call with the order id. That is a partial mechanic with hidden follow-up.
- **Exact fix:** apply `construct_infrastructure` in the work-order completion path (mirror the `construct_structure` branch), or have completion call `applyInfrastructureConstruction` for the bound `assetId`; keep `lastConstructWorkOrderId` idempotency so a later repair call cannot double-apply.
- **Positive regression:** complete a bound construct order → fence condition rises by exactly 10 (bounded 100) with no cash repair charge; a second apply with the same order id does nothing.
- **Negative regression:** an unbound or incomplete order id passed to `repair_infrastructure_asset` → `PRECONDITION_FAILED`, condition unchanged, no ledger entry.

---

## F-05 (Low) — Pasture rejection names an action, not a tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/housing.ts:520` sets `enablingTool: 'repair_infrastructure'`; the real tool is `repair_infrastructure_asset` (`registry/infrastructure.ts:250`). `repair_infrastructure` is only the tool's `action` (`:252`).
- **Why it matters:** an agent following the hint searches for a non-existent tool, adding friction to recovery.
- **Exact fix:** change the literal to `'repair_infrastructure_asset'`.
- **Positive regression:** `assign_pasture` on a field with a failed fence returns `PASTURE_ASSET_FAILED` with `enablingTool: 'repair_infrastructure_asset'`, and calling it clears the block.
- **Negative regression:** an unrelated failure (e.g. only a well) does not block pasture via this path, and the code string is unchanged.

---

## F-06 (Low) — Weather damage under-reports asset write-down

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:1276-1279` accumulates `writeDownCents` for structures only; assets are damaged at `:1321-1329` but contribute 0; the notice at `:1357` prints `${writeDownCents}c write-down`.
- **Why it matters:** asset-only storm damage shows "0c write-down" even though NAV (condition-priced) fell - misleading observability.
- **Exact fix:** add the asset condition loss valued at `infrastructureRegistrationCostCents(kind)` (or via `infrastructureAssetNavValueCents` before/after) into `writeDownCents`, or change the notice to say structures only.
- **Positive regression:** storm damages only a fence → notice reports a positive write-down matching the NAV delta.
- **Negative regression:** a storm with no exposed assets reports 0 and does not change NAV.

---

## F-07 (Low) — Observation projection omits overdue days and enabling tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:1873-1882` projects only `id, kind, conditionPct, dueDay, failed`.
- **Why it matters:** an agent reading observations (not the status tool) cannot see overdue days or the recovery tool, and must recompute overdue days - which is wrong (F-03).
- **Exact fix:** add `overdueDays: infrastructureOverdueDays(state, asset)` and `enablingTool` (repair/inspect) to the projection.
- **Positive regression:** an overdue asset shows `overdueDays > 0` and `enablingTool: 'inspect_infrastructure_asset'` in both the projection and `get_infrastructure_status`.
- **Negative regression:** a fresh, healthy asset shows `overdueDays: 0` and no enabling tool.

---

## F-08 (Low) — Registration schema admits arguments the handler ignores

- **Evidence class:** source-verified.
- **Where:** `register_infrastructure_asset` handler ignores `dueDay`/`conditionPct`/`repairCostCents` and echoes them in `ignoredArgs` (`registry/infrastructure.ts:187-191`), but the generated schema admits them (`input-schema-fallbacks.json`).
- **Why it matters:** the provider-visible contract permits values that are silently discarded. (It does prevent due-day forgery, since the handler always overwrites.)
- **Exact fix:** drop these keys from that tool's schema surface, or document them as accepted-but-ignored in the tool description.
- **Positive regression:** passing `dueDay: 400` returns `OK` with the asset's dueDay still 140 and `ignoredArgs: ['dueDay']`.
- **Negative regression:** passing an unknown key is still rejected by `additionalProperties: false`.

---

## F-09 (Low) — Inspect schema lists `kind` that the handler ignores

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:193` lists `kind` for `inspect_infrastructure_asset`; the handler reads only `assetId` (`registry/infrastructure.ts:218`).
- **Why it matters:** schema/handler drift; a caller may believe `kind` filters or is required.
- **Exact fix:** remove `kind` from the fallback for this tool or read it as an optional consistency check against the asset's kind.
- **Positive regression:** inspecting with `{assetId, kind:'fence'}` succeeds and ignores `kind`.
- **Negative regression:** inspecting with a mismatched `kind` either is rejected (if implemented as a check) or still resolves by `assetId` (documented), never by a caller-supplied kind.
