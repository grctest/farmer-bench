# Stage 1 — Orientation: can a chicken agent find its seam?

**Agent goal:** on day 1, learn that a layer flock exists, what care is due, what levers are available, and that the `manage_poultry` lifecycle seam exists at all.

**Intent:** `lat.md/livestock.md#Herds`, `lat.md/livestock.md#Poultry lifecycle and hatchery`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/providers.md#Prompt module`.

## Intended behavior

The farm opens with a 60-head layer herd `H-001` (`src/farmbench/engine/scenario.ts:113-126`). `get_herd_status` must publish ledger-derived care ages and due reasons without hidden truth (`lat.md/livestock.md#Herds`; `src/farmbench/engine/care.ts#careStatus` at `care.ts:213`). `buildObservation` must aggregate alerts — including `poultryAlerts` — and project a small set of actionable opportunities with `id`/`tool`/`label`/`requires` (`lat.md/tools.md#Observations`; `lat.md/tool-catalog.md#Info, compliance, and systems`). `get_profit_levers` exposes the same opportunity catalog (`src/farmbench/tools/registry/profit-levers.ts`). `manage_poultry` must be provider-visible and available on a chicken-only farm (`lat.md/livestock.md#Poultry lifecycle and hatchery`).

## What works now (verified, seed 1)

- `get_herd_status` → `OK` with per-herd health, condition, feed/water quality, premises, movements and due reasons.
- `get_profit_levers` → `OK`; observation exposes four opportunities (`crop`, `value_added_line`, `direct_sale`, `perennial`) with `id`/`tool`/`label`/`requires`, and a `deadlines` slice — the richer projection added after v1 (`src/farmbench/engine/observe.ts:841`).
- `poultryAlerts(state)` is aggregated into observation alerts (`src/farmbench/engine/observe.ts:700`), so a hatched-unplaced batch reaches the agent's read surface.
- `manage_poultry` is registered (`src/farmbench/tools/registry.ts:157`), has no availability predicate, is phase `M/A/E`, and is present in `availableToolsForState(state, 'morning')` — confirmed by probe (`src/farmbench/tools/registry.ts#availableToolsForState:431`).
- Provider schemas are complete: `exportToolSchemas()` for `manage_poultry` includes `action`, `herdId`, `eggs`, `batchId`, `hours`; `buy_livestock` includes `speciesId`/`head` (CF-1 FIXED).

## What is broken or missing now

**CF-12 (Medium, still open partial) — the poultry seam is only half-discoverable.**
- `PROFIT_OPPORTUNITIES` still has no poultry entry: the only livestock lever is the generic `herd` → `manage_livestock` at `src/farmbench/engine/profit-opportunities.ts:89-93`. An agent following `get_profit_levers` or observation opportunities is never told that `manage_poultry`, incubation, lighting or molt exist. The catalog was expanded for other domains (value-added, forage, perennial, automation) but not poultry.
- `HerdObservation` is still `Pick<HerdState,'id'|'speciesId'|'head'> & Partial<Pick<'feedReserveKg'|'healthPct'|'waterReserveL'>>` at `src/farmbench/engine/observe.ts:163-164`. It omits `productUnits`, `avgWeightKg` and any `poultryCycle` summary, so egg accrual and batch phase are invisible without a separate `manage_poultry status` call the agent does not know to make.
- `poultryAlerts` still emits exactly one alert type — "Chicks from … need placement" — at `src/farmbench/engine/poultry.ts:450-465`. There is no hatch-complete, lay-ready, molt-due or light-below-target alert.
- `lat.md/tool-catalog.md#Field and animals` still lists the livestock, apiary, animal-care, wildlife, soil-amendment and herd-health groups but omits `poultryToolEntries`, `predationToolEntries` and `species-husbandry` (the latter appears only in `lat.md/tool-catalog.md#Crop and animal expansion`). The first doc an agent reads hides the seam. (lat.md is owned by the parent agent; we document the gap, not edit it.)

**CF-14 (Medium, FIXED) — prompt control flow is now stated.** `PROMPT_TEMPLATE_LINES` includes "Reflection blocks end_phase; call end_day or reflect" and "every round is charged (morning allows 5)" (`src/farmbench/providers/prompt.ts:86-96`). The three-`end_phase`→reflection→`end_day` sequence was confirmed in probes. Residual: `CORE_TOOL_ARGUMENTS` (`prompt.ts:99-131`) still lists only `manage_livestock: ['action','herd_id']` — no `buy_livestock`, `manage_poultry`, `sell_product` or `send_to_processing`. This is now low-impact because native fallback schemas carry the real keys (CF-1 FIXED).

## Exact fixes

1. Add `{ id: 'poultry', label: 'Run a hatchery / layer program', tool: 'manage_poultry', requires: 'a registered layer or broiler herd' }` and `{ id: 'acquire_livestock', …, tool: 'buy_livestock' }` to `PROFIT_OPPORTUNITIES` in `src/farmbench/engine/profit-opportunities.ts:15`, with `opportunityAvailable` cases gated on `state.livestock.some(h => h.speciesId === 'layer' || h.speciesId === 'broiler')` and `state.finance.cashCents` respectively (`:145-185`).
2. Extend `HerdObservation` (`src/farmbench/engine/observe.ts:163`) with `productUnits`, `avgWeightKg` and a compact `poultryCycle` summary (batch id/phase/hatched/photoperiodHours/shellQualityPct) built in the herd-slicing function.
3. Extend `poultryAlerts` (`src/farmbench/engine/poultry.ts:438`) with `poultry:hatch:<batchId>`, `poultry:lay:<batchId>`, `poultry:molt:<batchId>` and `poultry:light:<batchId>` events derived from batch phase, placement day and light hours.
4. Add `buy_livestock`, `manage_poultry`, `sell_product`, `send_to_processing` and their action-specific keys to `CORE_TOOL_ARGUMENTS` (`src/farmbench/providers/prompt.ts:99`).
5. Have the parent agent list `poultryToolEntries`, `predationToolEntries` and `speciesHusbandryToolEntries` under `lat.md/tool-catalog.md#Field and animals`.
