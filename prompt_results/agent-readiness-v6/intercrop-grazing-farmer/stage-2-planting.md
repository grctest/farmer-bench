# Stage 2 — Planting

**Stage verdict: Partially functional.** The handler and engine path are complete; the **Exposed** gate fails because the generated provider schema omits the field id (F-60-03).

The agent calls `plant_intercrop` (`M/A/E`) with `fieldId`/`field_id` and a closed `companionId`/`companion_id` (`clover`, `vetch`, `cereal_rye`, `oats_nurse`, `cover_mix`). It must create one active companion per field, charge engine-priced seed cost, seed initial forage, and reject a second active companion. It is a direct field mutation, not a work order.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `plant_intercrop` registered once, `field_work`, `M/A/E`, action `plant_intercrop`, order 151 | source-verified | `src/farmbench/tools/registry/intercropping.ts` lines 23–45 |
| Provider-visible and in TOOL_REGISTRY | source-verified | `src/farmbench/tools/registry.ts` line 63 (import), 160 (spread), `#providerVisibleTools`, `#TOOL_BY_NAME` |
| Generated provider schema keys | source-verified (static schema import, **not** dispatcher probe) | `exportToolSchemas` → `plant_intercrop`: `action, advisoryOnly, companion_id, crop, cropLoadPct, crop_id, crops, forageTarget, neighbouringCrop, nitrogenForm, nitrogenTiming, payForSandbags, snow_cover_cm, verb, dry_run`. **`field_id`/`fieldId` absent.** |
| Alias normalization mirrors `companion_id → companionId`, `field_id → fieldId` | source-verified | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`; generated aliases from `src/farmbench/tools/input-schema-fallbacks.json` |
| Closed companion vocabulary | source-verified | `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES` lines 40–79, `#isIntercropId` 108–110; handler refuses with `UNKNOWN_PRODUCT` at `registry/intercropping.ts` line 37 |
| One active companion per field | source-verified | `plantIntercrop` lines 171–176: refuses `PRECONDITION_FAILED` when `intercrop` exists and `terminatedYearIndex === undefined` |
| Engine-priced seed cost, no caller price | source-verified | `plantIntercrop` lines 177–180 `Math.max(1, round(acres × seedCostCentsPerAcre))`; `pay()` lines 135–154 posts `seed` debit / `cash` credit and recomputes `finance.cashCents` from the ledger |
| Initial forage and competition factor | source-verified | `plantIntercrop` lines 193–195 adds `profile.forageKgHa` to `field.forageKgHa`; `intercropFactor` lines 494–507 applies `competitionFactor` only while `age <= 60` |
| No work order is created | source-verified | `plantIntercrop` returns `{...paid, fields}`; no scheduler call anywhere in the path |
| Field/pond/cash guards | source-verified | lines 163–168 (`UNKNOWN_FIELD`, `FIELD_UNAVAILABLE` on fish pond), 181–183 (`INSUFFICIENT_FUNDS`) |
| Invariant coverage | source-verified | `src/farmbench/engine/state/invariants-extra.ts` lines 548–565 |

## Complete trace

- **Public tool/action and exact schema.** `plant_intercrop`, domain `field_work`, action `plant_intercrop`, phases `M/A/E`. Handler reads `fieldId`/`field_id` and `companionId`/`companion_id` via `stringArgAny`. The exported schema admits `companion_id` but **not** `field_id`/`fieldId`, and declares no required alternatives (`REQUIRED_TOOL_ARGS` has no `plant_intercrop` entry). An empty call passes dispatch validation (`validationSchemaFor('field_work', true)` is broad) and reaches the handler, which returns `UNKNOWN_PRODUCT`.
- **Registration and availability predicate.** One entry; no `available` or `prerequisite`, so any M/A/E state with an existing field can call it. Provider-visible (`isAgentAdmitted`). No placeholder/shadow registration.
- **Handler.** `registry/intercropping.ts` lines 32–43: validates the companion id, then invokes `plantIntercrop(state, fieldId, companionId, state.clock)` and maps the engine result to `{state, code, data}`.
- **Engine mutation.** `src/farmbench/engine/intercropping.ts#plantIntercrop`: refuses unknown field, fish-pond field, unknown product, an already-active companion, and insufficient cash; then writes `field.intercrop = { companionId, plantedYearIndex, plantedDay, grazing: [] }`, adds initial `forageKgHa`, posts the seed ledger entry through `pay()`, and recomputes cash.
- **Scheduler/Night caller.** None. Night ticks advance soil/stands normally (`lat.md/simulation.md`), but the companion seam itself is mutated only by this tool and its siblings.
- **Persisted state and invariants.** `FieldState.intercrop` (`state/field-state.ts` line 225). Invariant checks on companion id, planted day, grazing cap and record shape. No check that `forageKgHa` equals the profile's initial forage; no check that only one companion is active across a field (enforced in the handler).
- **Observation/alert.** `get_intercrop_status` reports companion/age/forage; `intercropAlerts` raises `intercrop:<field>` and `field:<id>:cover_ready` once termination age is reached. `intercropFactor` feeds `get_intercrop_status` `qualityFactor` and agronomy quality.
- **Ledger/NAV settlement.** `pay()` posts `seed` debit / `cash` credit and derives `finance.cashCents = accountBalanceCents(ledger, 'cash')`. The newly created standing forage is **not** a NAV asset (`src/farmbench/engine/scoring.ts#collectRawSums` prices inventory lots and `herd.feedReserveValueCents`, not `forageKgHa`), so the cost is immediately expensed from NAV while the benefit is deferred — economically coherent for the plant stage.
- **Exact source symbols.** `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `#plant_intercrop` invoke; `src/farmbench/engine/intercropping.ts#plantIntercrop`, `#INTERCROP_PROFILES`, `#intercropFactor`, `#pay`; `src/farmbench/tools/registry.ts#fallbackInputSchema`, `#mutationToolArgKeys`, `#REQUIRED_TOOL_ARGS`, `#exportToolSchemas`; `src/farmbench/engine/state/invariants-extra.ts`.
- **Evidence class.** source-verified. Schema keys obtained by importing `exportToolSchemas` and printing property names — a **static schema inspection**, not a dispatcher/provider run.

## Gate assessment

- **Exposed — FAIL.** The exported schema does not admit `field_id`/`fieldId`, so a schema-conformant provider cannot name the target field. It also admits unrelated keys (`payForSandbags`, `nitrogenForm`, `snow_cover_cm`, …) and declares no required alternatives (F-60-03, F-60-06).
- **Reachable — pass** (field exists at opening; companion vocabulary is closed; cash 10,000,000¢ covers any seed cost).
- **Executed — pass** (direct mutation; idempotent rejection when a companion is already active; no partial mutation on rejection — cash is checked before both ledger and field are written).
- **Effective — pass** (forage created; `intercropFactor` competition live in `src/farmbench/engine/agronomy.ts` line 1846).
- **Observable and recoverable — pass** (status and alerts; `UNKNOWN_PRODUCT` / `PRECONDITION_FAILED` / `INSUFFICIENT_FUNDS` are specific and non-destructive).
- **Settled and durable — pass** (balanced ledger posting; cash derived from ledger; state survives nightly invariant gate).
- **Repeatable and economical — pass** (replanting is allowed after `terminatedYearIndex` is stamped; no caller-controlled price).

## Findings raised here

- **F-60-03 (High)** — provider schema omits the field id. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-60-06 (Low)** — schema noise / missing required alternatives. See [findings-and-fixes.md](findings-and-fixes.md).
