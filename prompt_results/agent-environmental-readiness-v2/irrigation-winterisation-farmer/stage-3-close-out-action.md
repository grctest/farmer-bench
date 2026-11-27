# Stage 3 — Close-out action

**Verdict: Works via `winterise_irrigation`; the prompt-named `servicePivot` cannot winterise.**

**Design intent.** `lat.md/land-water.md#Water operations` describes `servicePivot` as raising uniformity, and `#Irrigation hazards and frost` describes the priced close-out separately. The prompt treats `servicePivot` as the close-out; source shows that is a mismatch.

**Source-verified trace (S).**
- `tools/registry/field-work.ts#winterise_irrigation` (`:221-228`) dispatches `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:1859-2008`): validates field and `hasIrrigationSystem`, refuses `NO_IRRIGATION_SYSTEM` / `ALREADY_CONTAINED` / `INSUFFICIENT_FUNDS`, posts one balanced `utilities`/`cash` 6,000-cent ledger entry, then either (a) activates a machine+operator work order or (b) directly completes and calls `applyWinteriseCompletion` to stamp the field. Queued completions route through `crop-completion.ts#applyCropWorkOrderCompletion:2667`.
- `water-operations.ts#servicePivot` (`:504-538`) only debits `PIVOT_SERVICE_COST_CENTS` and raises `pivotUniformityPct` by `PIVOT_SERVICE_GAIN`; it never writes `winterisedYearIndex`/`winterisedDay`. Exposed via `registry/water-operations.ts#waterOpsToolEntries:129`.
- Fallback schema keys exist for both `winterise_irrigation` and `manage_water_ops` in `tools/input-schema-fallbacks.json`.

**Runtime probe (R).** Not run for the stateful tool (requires a `FarmState` fixture and `bun` CLI); helper-level winterisationStatus behavior was probed (stage 2).

**What works / gaps.** Real state mutation plus settlement, with a no-machine path so an owner-only farm can close out. Gap: an agent following the prompt literally (`servicePivot`) pays 6,000 cents for uniformity and remains exposed to a burst — a real agentic trap. Secondary: a pivot field (`pivotUniformityPct` set) is auto-eligible via `hasIrrigationSystem:821` even with no water right, so "has system" is inferred from maintenance state.

**Fix.** Either (a) add a `winterise` action to `manage_water_ops` that delegates to `createWinteriseIrrigationWorkOrder`, or (b) document in the tool description that `servicePivot` is not winterisation and name `winterise_irrigation` as the enabling tool (`tools/registry/water-operations.ts`, `water-operations.ts#servicePivot`).
