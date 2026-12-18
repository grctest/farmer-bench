# Findings and fixes — bin-and-silo steward farmer

All findings are **source-verified** against current code. No runtime dispatcher probe was performed, so no finding is `runtime-probed`. Severity per prompt §6: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead / materially misleading / economically exploitable / major compliance gap; Medium = partial mechanic / hidden state / material agent friction; Low = localized schema/document/helper drift.

## C-42-1 — Critical: provider-facing `manage_storage` schema cannot name the bin, lot, or airflow

**Claim label:** source-verified (current source + a static inspection of `exportToolSchemas()`; **not** a runtime dispatcher probe).

**Evidence.**
- `src/farmbench/tools/registry.ts#exportToolSchemas` emits each tool's `inputSchema`; `src/farmbench/providers/prompt.ts#providerToolsForSession` sends that exact schema to providers.
- `src/farmbench/tools/registry.ts#mutationToolArgKeys` keeps only generated keys whose words appear in the tool description/name/action. The `manage_storage` description (`storage.ts:2352-2353`) mentions "estimate grain drying and storage … standby observer" — no `structure`, `lot`, `aerate`, `baited`, or `move`.
- Static inspection of `exportToolSchemas()` for `manage_storage` returned properties:
  `action, availableHours, bin_id, crop, cropLoadPct, crop_id, crops, crustedGrain, dryingTempC, extraStorageKg, grainKg, grainLotId, grainTemperatureC, neighbouringCrop, payForSandbags, standbyObserver, storageBookedLb, troughSpaces, verb, worker_id, dry_run`.
  **Missing:** `structureId`/`structure_id`, `lotId`/`lot_id`, `airflowHours`, `baited`, `toStructureId`, `destinationStructureId`.
- Handlers read exactly the missing keys: `prepBin` reads `stringArg(input,'structureId')` and `input['baited']` (`storage.ts:827,895-902`); `aerateStorage` reads `stringArg(input,'lotId')` and `numberArg(input,'airflowHours',24)` (`storage.ts:1715-1717`); `moveStorageLot` reads `structureId||toStructureId||destinationStructureId` and `lotId` (`storage.ts:1874-1878`).
- `normalizeToolArgKeys` only mirrors snake↔camel of the same base; `bin_id`→`binId` and `grainLotId` have no alias to `structureId`/`lotId` (`registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`). `stringArg` reads a single key, not a semantic alias (`registry-types.ts#stringArg`).
- Native raw-key callers still work: `src/farmbench/runner/scripted-day-loop.ts:526` calls `manage_storage` with `{action:'dry_batch', lotId, targetMoisturePct}`, and dispatcher validation uses the broad domain-wide `validationSchemaFor` that includes `ALL_TOOL_ARG_KEYS`. So this is a **public/provider-surface blocker**, not an engine blocker.

**Impact.** The persona's three core actions — `prep_bin`, `aerate`, `move` — cannot be expressed by a provider-driven agent through the advertised schemas. This is a core-loop blocker for the audited strategy.

**Exact fix.**
- In `src/farmbench/tools/registry.ts#mutationToolArgKeys`, keep any key in `handlerArgSurfaceFor(name)` (non-strict surface) for mutation tools, so recorded handler keys are never dropped by the description-word filter. Alternatively, give `manage_storage` a hand-written `inputSchema` in `src/farmbench/tools/registry/storage.ts#storageToolEntries` with typed `action`, `structureId`/`structure_id`, `lotId`/`lot_id`, `airflowHours` (number, >0, ≤24), `baited` (boolean), `toStructureId`/`destinationStructureId`, `targetMoisturePct`, and `dry_run`; then `withDeclaredRequiredArgs` keeps it verbatim.
- Add the semantic aliases `binId`/`bin_id` → `structureId` and `grainLotId` → `lotId` to `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` **only if** intended (prefer exposing the real handler keys over inventing aliases).
- Regenerate `src/farmbench/tools/input-schema-fallbacks.json` and any tool manifest in the same change so the JSON artifact and the TS-derived provider schema agree (the JSON already lists the full `manage_storage` key set; the TS-derived provider schema does not — a drift).
- Bump `TOOL_SCHEMA_VERSION` per `src/farmbench/tools/registry.ts#TOOL_SCHEMA_VERSION`.

**Positive regression scenario.** With seed 3, standard ruleset, 365-day horizon: `exportToolSchemas()` for `manage_storage` includes `structureId`, `lotId`, `airflowHours`, `baited`; a provider-style call `{action:'prep_bin', structureId:'grain_bin_hopper'}` returns `OK` with a 2,500c `storage`/`cash` posting; `{action:'aerate', lotId:<wet lot>, airflowHours:24}` returns `OK` with reduced moisture and a fan ledger post.

**Negative regression scenario.** Unknown keys (`priceCents`, `moisturePct` claim, `airTemperatureC`) remain rejected/echoed as ignored; a `manage_storage` call without a valid `structureId`/`lotId` still returns `VALIDATION_ERROR`; the duplicate-name construction guard still throws on a second `manage_storage` registration.

---

## H-42-2 — High: `manage_storage` advertised description and prompt cheat-sheet omit the conditioning actions

**Claim label:** source-verified.

**Evidence.** `storage.ts:2352-2353` describes `manage_storage` only as estimating drying, reporting crop profiles, and assigning a bin-entry standby observer. The dispatch table (`storage.ts:2354-2404`) actually supports `prep_bin`, `bait`, `bin_prep_status`, `enter_bin`, `dry_batch`/`dry`, `aerate`, `assign_bin_observer`, `hold_flowers`, `protect_clamp`, `refuel_dryer`, `move`, and `estimate`. The prompt cheat-sheet `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS` has `store_grain: ['lotId','structureId']` but no `manage_storage` entry; the only storage guidance (`prompt.ts:659`) says "check manage_storage status … before aerating" without an action or argument name. Generated provider schemas carry no `action` enum (only `type: string`), so the agent has no discoverable list of actions.

**Impact.** Advertised capability is dead for this persona: even a schema that admitted `structureId` would not tell the agent that `prep_bin`/`aerate`/`move` exist. Materially misleading about what the tool does.

**Exact fix.**
- Rewrite the `manage_storage` description in `src/farmbench/tools/registry/storage.ts#storageToolEntries` to enumerate the actions with their arguments, e.g. `Actions: prep_bin (structureId, baited), bin_prep_status (structureId), aerate (lotId, airflowHours), move (lotId, structureId), bait (structureId), dry_batch (lotId, targetMoisturePct), enter_bin, assign_bin_observer, protect_clamp, refuel_dryer, estimate`.
- Add a generated `action` enum to the provider schema for tools whose description lists `Actions:` (extend `src/farmbench/tools/registry.ts#mutationToolArgKeys`/`canonicalizeProviderSchema`), derived from the same action list so it cannot drift.
- Add `manage_storage: ['action','structureId','lotId','airflowHours','baited']` to `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS`.

**Positive regression scenario.** Provider prompt/schema for `manage_storage` lists `prep_bin`, `aerate`, `move` as selectable actions with their arguments; an agent following only the advertised surface can complete a prep→aerate→move cycle.

**Negative regression scenario.** An unsupported action string still returns `estimateStorage` fallback / `VALIDATION_ERROR` rather than reaching a handler; the action enum cannot include a tool name not in the dispatch table.

---

## M-42-3 — Medium: `prepBin` refuses to renew a stale same-year prep

**Claim label:** source-verified.

**Evidence.** `src/farmbench/tools/registry/storage.ts#prepBin:851-874` short-circuits when `lastBinPrepYearIndex === state.clock.yearIndex && lastBinPrepDay !== undefined`, returning `alreadyPrepped:true`, `costCents:0`, `ownerHours:0` — with no freshness check. `binPrepStampMatchesYear` (`src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear`) requires elapsed ≤ `BIN_PREP_FRESH_DAYS = 180` and the same year; `binPrepSpoilageMultiplier` therefore returns the unprepped multiplier for a prep older than 180 days. `binPrepStatus` reports `stampMatchesYear:false` truthfully, but the agent has no recovery action. The empty-bin fraction *is* now enforced at Night: `createMarketSystem` passes `binQuantities` into `binPrepSpoilageMultiplier` (`market-system.ts:622-629`), resolving the older "one tool path only" half of M-42-3.

**Impact.** Hidden state and material agent friction: a spring-prepped bin filled in late autumn silently loses the prep benefit and cannot be re-prepped in that year.

**Exact fix.** In `src/farmbench/tools/registry/storage.ts#prepBin`, change the already-prepped guard to `if (binPrepStampMatchesYear(structure, state.clock))` so a stale or future-dated stamp falls through to the normal paid re-prep path (still gated by the empty-bin threshold, cash and owner hours). Keep `bin_prep_status` reporting `stampMatchesYear` so the agent can see expiry. Optionally emit a `BIN_PREP_EXPIRED` alert from `storage.ts#binPrepStatus`.

**Positive regression scenario.** Prep a bin on day 40, advance to day 250 (elapsed 210 > 180) with the bin empty-ish and cash ≥ 2,500c: `prep_bin` charges once, stamps the new day, and Night shrink uses the baited multiplier.

**Negative regression scenario.** Prep on day 200 and call `prep_bin` again on day 210: returns `alreadyPrepped:true`, `costCents:0`, no second stamp; a stale stamp on a non-empty bin still fails `VALIDATION_ERROR`.

---

## M-42-4 — Medium: `get_storage_status` reads non-regime weather and omits prep/capacity/failed-storage flags

**Claim label:** source-verified.

**Evidence.** `src/farmbench/tools/registry/observability.ts#getStorageStatus:257-262` calls `dailyWeather(seed, day)` directly (no `climate`/`climateCatalog`), so its `airTemperatureC`, `relativeHumidityPct` and `equilibriumMoisturePct` ignore the persisted climate regime. Aeration (`storage.ts#storageWeather` → `weatherForRunDay` → `weatherForStateRead`) and Night shrink use the regime-aware resolver, so the displayed equilibrium can disagree with the applied one. The same tool's `data` has no prep stamp, bin capacity, or failed-bin flag; those live on `manage_storage action=bin_prep_status` and `get_infrastructure_status`.

**Impact.** Observation fidelity gap: under a non-neutral regime the agent plans aeration against the wrong equilibrium, and the "orientation" tool does not fully disclose the storage state the persona needs.

**Exact fix.** In `src/farmbench/tools/registry/observability.ts#getStorageStatus`, replace the `dailyWeather` call with `weatherForRunDay({ seed, climate: state.climate, yearIndex: state.clock.yearIndex, day: state.clock.day, climateCatalog })`, matching `storage.ts#storageWeather`, and label the equilibrium basis. Add a bounded `bins` slice to the same result: `structureId`, `capacityBu`, `occupiedBu`, `binPrepStamp`, `stampMatchesYear`, `binBaited`, and `failedStorage` from `failedStorageSpoilageFactor(state, structureId) > 1`, with `enablingTool: manage_storage`/`repair_infrastructure_asset`.

**Positive regression scenario.** With a persisted drought regime, `get_storage_status.equilibriumMoisturePct` equals the value `storageAirForDay` computes for the same day; the `bins` slice shows a failed bin with `failedStorage:true` and the repair enabling tool.

**Negative regression scenario.** A caller-supplied `grainTemperatureC` remains in `ignoredArgs` and never changes the readout; an unknown lot still returns `UNKNOWN_LOT`; no new field mutates state.

---

## L-42-5 — Low: `get_bin_safety_status` uses air temperature as a grain-temperature fallback

**Claim label:** source-verified.

**Evidence.** `src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status:572-576` passes `lot.grainTemperatureC ?? air.airTemperatureC` into `binSafetyStatus`. `src/farmbench/tools/registry/observability.ts#getStorageStatus:278-288` instead falls back to `PROVISIONAL_WARM_GRAIN_TEMP_C = 25` and explicitly states "never air temperature". The two safety readouts therefore disagree on the same lot.

**Impact.** Localized misleading readout; a cool day can make bin-safety risk look benign while storage status prices warm-grain risk.

**Exact fix.** Import `PROVISIONAL_WARM_GRAIN_TEMP_C` from `observability.ts` into `src/farmbench/tools/registry/infrastructure.ts` and use `lot.grainTemperatureC ?? PROVISIONAL_WARM_GRAIN_TEMP_C` in `get_bin_safety_status`, with a `grainTemperatureSource` field matching `get_storage_status`.

**Positive regression scenario.** A lot with no recorded temperature shows the same 25 °C basis and `provisional_assumption` source on both status tools.

**Negative regression scenario.** A lot with a recorded `grainTemperatureC` still uses that reading on both tools; the bin-entry confined-space gate is unchanged.

---

## L-42-6 — Low: aeration failure paths return empty `data`

**Claim label:** source-verified.

**Evidence.** `src/farmbench/tools/registry/storage.ts#aerateStorage:1748` returns `{ state, code: result.code, data: {} }` for every failure (`VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, bushel-only block), unlike the success branch which returns moisture, fan cost and air source.

**Impact.** Agent cannot learn why aeration failed without guessing; minor recoverability friction.

**Exact fix.** Extend `aerateGrainLot`'s failure union to include a `reason`/`data` payload (e.g. required vs available cash, invalid airflow bounds, lot unit), and forward it in `aerateStorage`'s failure branch with an `enablingTool` where applicable.

**Positive regression scenario.** An aeration call with insufficient cash returns `INSUFFICIENT_FUNDS` with `requiredCents`, `availableCents` and `enablingTool: borrow_operating_line`.

**Negative regression scenario.** State is unchanged on any failure; no ledger or moisture write occurs.

---

## Resolved since prior audit

No prior `bin-silo-steward-farmer` report existed in the target folder at audit time (folder was absent). The following are taken from the prompt's implementation notes and re-verified against current source; they are **source-verified**, not `runtime-probed`.

- **H-42-1 (caller-controlled aeration cost) — fixed and re-verified.** `src/farmbench/tools/registry/storage.ts#aerateStorage` supplies engine constants `AERATION_FAN_COST_CENTS_PER_HOUR = 120` and `AERATION_EXCHANGE_RATE_PER_HOUR` (via `drying.ts`); `drying.ts#aerateGrainLot` caps airflow at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24` and min's the exchange rate against the engine ceiling. Caller air temperature/humidity/exchange-rate keys are ignored and echoed (`storage-logistics.ts#storageAirForDay`). Fan cost is posted `utilities`/`cash`. See [04-holding.md](04-holding.md).
- **M-42-2 (heating shrink) — fixed and re-verified.** Night `createMarketSystem` computes `siloHeatingRisk` from the lot's recorded grain temperature (fallback `PROVISIONAL_GRAIN_TEMPERATURE_C`, never air temperature) and prices heating as a real bushel loss via `siloHeatingLossBu`, posting a `heating` loss and a `SILO_HEATING` notice with realized cents. See [04-holding.md](04-holding.md).
- **M-42-3 (empty-bin fraction on one tool path only) — partially resolved; residual tracked above.** `binPrepSpoilageMultiplier` now accepts `storedQuantity`, and `createMarketSystem` passes per-bin quantities, so the empty-bin fraction is enforced at Night. The remaining freshness-renewal friction is re-filed as current finding **M-42-3** in this report (same label retained per prompt guidance that prior reports may preserve finding IDs).

## Finding-ID map

| ID | Severity | Stage(s) | Status |
|---|---|---|---|
| C-42-1 | Critical | 1,2,3,4,7 | Open |
| H-42-2 | High | 1,2,3,7 | Open |
| M-42-3 | Medium | 2 | Open (residual; original empty-bin half resolved) |
| M-42-4 | Medium | 1,4 | Open |
| L-42-5 | Low | 1 | Open |
| L-42-6 | Low | 4 | Open |
| H-42-1 | — | 4 | Resolved since prior audit |
| M-42-2 | — | 4 | Resolved since prior audit |
