# Stage 1 — Identity, catalog and discovery (Roller)

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `get_machinery_status` (equipmentCatalog projection) — schema {equipmentId,name,kind,tier,leadTimeDays,purchasePriceCents,usedPriceCents,leaseCentsPerMonth,cropScope,powerRequirementHp,capabilities}
- **Registration & availability predicate:** `machineryToolEntries` → `TOOL_REGISTRY` (unique name); provider-visible; phase M/A/E
- **Handler:** `registry/machinery.ts#machineryToolEntries` status handler (`:614-830`)
- **Engine mutation:** none (read-only projection of catalog truth)
- **Scheduler / Night caller:** n/a
- **Persisted state & invariants:** `context.catalog.equipment.machines` (committed-artifact source)
- **Observation / alert:** `buildObservation` + status readout
- **Ledger / NAV settlement:** none
- **Exact source symbols:** `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `catalog/data/equipment.json`, `registry/machinery.ts#machineryToolEntries`
- **Entity-specific reality at this stage:** working width 6.1 m, rate null (width-derived), sole operation `roll`; width/rate omitted from status projection (ROLLER-S1).

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

### ROLLER-S1 — Medium: Advertised working width and field capacity are not published to the agent

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:644-658`). The engine does consume width/rate when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read. The catalog rate is null for this roller, so capacity is width-derived. Re-verified source-verified.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:644-658`.

- **Positive regression:** A status call shows exactly the catalog width/capacity/speed the work-order builder uses.
- **Negative regression:** A status call never invents a capacity for a catalog row with null fields.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
