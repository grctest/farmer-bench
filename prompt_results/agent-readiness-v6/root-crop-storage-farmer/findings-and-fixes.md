# Findings and fixes — root-crop storage specialist

Ranked Critical/High/Medium/Low. Every item is source-verified unless labelled otherwise. Runtime not re-probed.

## F24-01 (High) — `store_root_crop` trusts caller clamp regime and defaults to protected

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/storage.ts#storageToolEntries` (`store_root_crop` invoke, lines 2252-2258, 2451); paid path `protectClampPaid` (`storage.ts:159-210`); consumer `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`crop-quality.ts:1443-1446`).
- **Why:** `store_root_crop` reads `clampCondition` (or `frostProtection:true`) and writes it to the persisted lot record, and when the caller omits it, it defaults to `'protected'`. The only paid protection path is `manage_storage protect_clamp` (1,200 cents, `PROTECT_CLAMP_COST_CENTS`). Because Night decay multiplies monthly loss by `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER[clampCondition]` (protected = 1, warm/wet/frozen up to 3), a caller gets the best-case multiplier for free and the paid tool is bypassed.
- **Exact fix:** in `store_root_crop`, do not accept `clampCondition`/`frostProtection`; initialize `clampCondition` to `'warm'` (or an explicit "unprotected" state) and require `manage_storage protect_clamp` to set `'protected'`. Alternatively route the argument through `protectClampPaid` so the 1,200c charge is posted once. Keep `clampHoldDays` but validate against the same band.
- **Positive regression:** storing a lot with no clamp args yields `clampCondition !== 'protected'` and Night loss uses the unprotected multiplier; calling `protect_clamp` posts 1,200c and then yields `'protected'`.
- **Negative regression:** a replay of `store_root_crop` with `frostProtection:true` twice must not post two protection charges (idempotent), and a non-root lot must still return `NON_ROOT_CROP`.

Re-verified: `storage.ts:2252-2258` still defaults `clampCondition` to `'protected'` (and maps `frostProtection:true` to it) with no ledger posting; the persisted write is `:2447-2459`; `protectClampPaid` still charges 1,200c at `:180-191`; the Night multiplier is `crop-quality.ts:1443-1446`. (source-verified) Fix assessed **valid as written**.

## F24-02 (High) — caller cellar temperature/humidity drive Night rot without catalog-band validation

- **Evidence class:** source-verified.
- **File/symbol:** `store_root_crop` (`storage.ts:2214-2251, 2454-2458`); consumer `advanceStoredCropQuality` → `potatoCellarRotSharePct`/`rootCellarConditionMultiplier` (`crop-quality.ts:1419-1467`); contrast `configure_root_store` (`storage.ts:2692-2702`).
- **Why:** `store_root_crop` accepts any finite temperature in [-5,40] and RH in [0,100] and persists them as `holdingTempC`/`holdingRhPct`. Night rot increases with warm/wet readings, so an agent can simply declare 4C/92% (the ideal band) at store time and avoid rot, even for an unventilated or failed structure. `configure_root_store` validates the same readings against the catalog safe band, so the entry tool is weaker than the correction tool.
- **Exact fix:** validate `temperatureC`/`relativeHumidityPct` against `profile.safe_storage_temperature_c` / `safe_storage_relative_humidity_pct` in `store_root_crop`, or ignore them and require `configure_root_store` for condition entry. Persisted holding conditions must be a recorded measurement, not a caller claim that reduces loss.
- **Positive regression:** storing at 20C/70% records the reading and Night rot is higher than at 4C/92%.
- **Negative regression:** a caller passing 4C/92% with `ventilationOn:false` is either refused or does not receive the low-rot benefit; a non-root unit is refused.

Re-verified: the range-only check is `storage.ts:2218-2251`, persistence `:2454-2458`; `configure_root_store` compares to `safe_storage_temperature_c`/`safe_storage_relative_humidity_pct` at `storage.ts:2692-2702`; Night consumes the persisted values at `crop-quality.ts:1421-1441`. (source-verified)

Scope correction (incomplete): the same caller-trust applies to `ventilationOn`, which defaults to `true` (`storage.ts:2216-2229`) and is persisted (`:2453`) even though Night penalises only `ventilationOn === false` by 1.5× (`crop-quality.ts:1458`). No structure capability or fan cost is checked, so the low-loss ventilation state is also free. Include ventilation in the fix above (derive from the structure or charge it).

## F24-03 (Medium) — default `clampHoldDays` from curing window can violate the enforced 10-30 band

- **Evidence class:** source-verified.
- **File/symbol:** `store_root_crop` (`storage.ts:2329-2348`); `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` (`crop-quality.ts:148-155`).
- **Why:** `potatoCureOutcome` returns 5 curing days when soil temp > 25C and 8 when > 20C. `store_root_crop` defaults `clampHoldDays` to `quality.curingDays ?? 14`, then refuses values below 10 with `INVALID_CLAMP_HOLD_DAYS`. An agent that omits the argument on a warm-soil harvest is refused through no fault of its own, and the refusal does not state that the default itself was out of band.
- **Exact fix:** clamp the default into `[10,30]` (`Math.min(30, Math.max(10, quality.curingDays ?? 14))`), or disclose the default and the band in the refusal data and name the accepted range.
- **Positive regression:** a lot with `curingDays = 5` stored without `clampHoldDays` succeeds with `clampHoldDays = 10`.
- **Negative regression:** an explicit `clampHoldDays = 9` or `31` still returns `INVALID_CLAMP_HOLD_DAYS`.

Re-verified: default at `storage.ts:2329-2332`, band refusal `:2333-2348`; `potatoCureOutcome` still returns 5/8/14/21 by soil temperature (`crop-quality.ts:148-155`). (source-verified) Fix assessed **valid as written**.

## F24-04 (Medium) — `protect_clamp` points at a tool that cannot set clamp condition

- **Evidence class:** source-verified.
- **File/symbol:** `protectClampPaid` (`storage.ts:173-178`); `configure_root_store` (`storage.ts:2601-2744`).
- **Why:** an already-protected lot returns `PRECONDITION_FAILED` with `enablingTool: 'configure_root_store'`, but `configure_root_store` only writes temperature, RH and ventilation — it never changes `clampCondition`. The agent is sent to a tool that cannot resolve the state.
- **Exact fix:** point to the actual recovery (`manage_storage` with a different clamp action if one exists, or `store_root_crop`/`protect_clamp` guidance), or add a `clampCondition` action to `configure_root_store` with the same paid/validated semantics.
- **Positive regression:** the refusal's enabling tool can actually change the condition.
- **Negative regression:** referencing an unregistered tool name is dropped by `validateRegisteredToolReference` rather than emitted.

Re-verified: `storage.ts:173-178` still emits `enablingTool: 'configure_root_store'`; the handler's persisted write is only `holdingTempC`/`holdingRhPct`/`ventilationOn` (`storage.ts:2704-2718`), so the tool cannot change `clampCondition`. (source-verified) Fix assessed **valid as written**; no alternate clamp action exists in `manage_storage`, so the second alternative (extend `configure_root_store`) is the concrete path.

## F24-05 (Low) — root occupancy treats any stored lot's unit as hundredweight

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt` (`storage-logistics.ts:142-146`), `#rootOccupancyCwt` (`:253-269`).
- **Why:** `rootQuantityCwt` returns `quantity` unchanged for any unit other than `t`/`short_ton`, including `bu`. `rootOccupancyCwt` sums every lot sharing a structure id without checking the unit is a root weight unit, so a mis-assigned grain lot would be counted as cwt and could falsely fill a root structure.
- **Exact fix:** filter `rootOccupancyCwt` to `isRootWeightUnit(lot.unit)` and throw or skip otherwise.
- **Positive regression:** a root structure with only root lots reports the correct occupied cwt.
- **Negative regression:** a `bu` lot sharing the id is ignored rather than counted as cwt.

Re-verified: `rootQuantityCwt` (`:142-146`) and `rootOccupancyCwt` (`:253-269`) are unchanged; `isRootWeightUnit` exists at `:137-139` and is not used by the occupancy sum. (source-verified)

## F24-06 (Low) — documented implementation-map files are missing

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** the prompt and AGENTS contract name these as the current implementation map, but `glob lat.md/*.md` does not return them. An agent following the brief wastes turns on missing references.
- **Exact fix:** restore the files or update the brief/AGENTS contract to the current doc names.
- **Positive regression:** every named map file resolves.
- **Negative regression:** a wiki link to a missing section is reported by `lat check`.

Re-verified: `glob lat.md/*.md` still returns none of the four named files. (source-verified, filesystem)

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F24-01 | Confirmed (source-verified; fix valid as written) |
| F24-02 | Corrected (scope incomplete: `ventilationOn` is also caller-trusted/free; core defect confirmed) |
| F24-03 | Confirmed (source-verified; fix valid as written) |
| F24-04 | Confirmed (source-verified; fix valid as written) |
| F24-05 | Confirmed (source-verified) |
| F24-06 | Confirmed (source-verified, filesystem) |

Counts: confirmed 5 / corrected 1 / invalidated 0 / new 0.
