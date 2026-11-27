# Findings and fixes — cow farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

## COW-01 — High — cattle-only economics unproven

**Finding (source-verified + committed-artifact).** No fixed-seed cattle-only margin is published. `README.md:3–5` and `docs/reference/scripted-year-baseline.json` cover a mixed crop-and-layer script and are unprofitable on seed 1. No public-dispatcher probe was run, so runtime settlement success is not claimed.

**Fix.** Add seed-1 dairy-only and beef-only driver assertions with positive NAV deltas, or publish catalog-derived margin bands in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: dairy-only season ends with balanced ledger and positive NAV. Negative: no-cooler run shows tank dump share and no premium cash.

## COW-02 — Medium — dairy status/cooling capabilities are actions, not tools

**Finding (source-verified).** The prompt names `manage_dairy get_dairy_status`, `cool_tank` and `service_cooler`, but no standalone tools exist with those names; they are actions of `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` lines 1676–1843). Tool-name discovery misses them.

**Fix.** Register provider-visible aliases `get_dairy_status`, `cool_tank`, `service_cooler` delegating to the `manage_dairy` handler, or list them explicitly as prerequisites in `get_profit_levers`.

**Regression scenarios.** Positive: alias call returns tank temperature and cooler capacity. Negative: cooling without a bound bulk tank returns `PRECONDITION_FAILED` with `enablingTool: manage_dairy action=bind_tank`.

## COW-03 — Medium — manure liability split across three surfaces

**Finding (source-verified).** MMP status (`tools/registry/compliance.ts`), field application (`tools/registry/manure.ts#manureToolEntries`) and storage/compost (`tools/registry/manure-storage.ts#manureStorageToolEntries`) are distinct registries with distinct state (`engine/manure-management.ts`, `manure-application.ts`, `manure-storage.ts`). No observation merges filings, facility fill and application records.

**Fix.** Add a `manureReadiness` block to `src/farmbench/engine/observe.ts#buildObservation` combining `mmpCadenceView`, `daysToFull` and application records, each with an enabling tool.

**Regression scenarios.** Positive: one view lists an overdue filing, a 90%-full pit and a pending application. Negative: a beef farm below `MMP_ANIMAL_UNIT_THRESHOLD = 500` shows no MMP fee deadline.

## COW-04 — Low — synthetic NMP threshold enforcement disabled

**Finding (source-verified).** `engine/manure-management.ts#SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'` (line 81). A plan can be filed without enforcing nutrient limits; this is a disclosed product decision but must be visible to an agent relying on compliance status.

**Fix.** Include `nmpThresholdEnforcement: 'disabled'` in `get_mmp_status` data.

**Regression scenarios.** Positive: status discloses the disabled threshold. Negative: an over-application is not silently reported as compliant.

## Verified working (no finding)

- Wood curve, daily milk, SCC/components and tank tick have live callers (`engine/dairy-operations.ts:62,343,727`; `engine/livestock-tick.ts:1179`).
- Dry-off rule at 305 days is live (`shouldDryOff`, `livestock-tick.ts:855`).
- Gestation/sync/embryo have a Night caller (`advanced-reproduction.ts:214`, `labor-system.ts:690`).
- Ration/resource/mortality helpers consume persisted state (`livestock-ration.ts:194`, `livestock-reserves.ts:194,272`).
- Four manure paths with engine-derived nutrients and invariant checks (`manure-application.ts:456`, `state/manure-invariants.ts:17`).
- One sale gate and one head/value write-down (`livestock-sale-gate.ts:274`, `livestock-value.ts:129`).

## Evidence limits

All findings source-verified. Runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
