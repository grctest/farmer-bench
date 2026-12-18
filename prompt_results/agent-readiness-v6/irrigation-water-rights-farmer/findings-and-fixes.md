# Findings and fixes — irrigation and water-rights farmer

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days · every finding is **source-verified** (no runtime probe, no tests run).

**Ranking:** Critical = core-loop blocker / state corruption / harness crash / money mint. High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap. Medium = partial mechanic, hidden state, or material agent friction. Low = localized schema/document/helper drift.

**Counts:** Critical 0 · High 2 · Medium 5 · Low 4 · Resolved 1.

---

## F27-01 — [Resolved] VRI half-water bug is fixed in current source

- **Claim in prompt:** `settleVariableIrrigation` acreage-weights zone depth but charges full ordered mm, so two equal zones receive half the paid water (listed as "Still open (High)").
- **Current source:** `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` (L101–125) assigns `appliedMm` in full to every zone (L120) and `effectiveMm = appliedMm × factor` (L121); `applyIrrigateCompletion` (`water-rights.ts:1893–1901`) acreage-weights only the *effective* mm, and charges unweighted `appliedMm × order.acres` (`water-rights.ts:1911–1932`). Git commit `2bd5e8f9c` (historical lead) removed the old `zoneMm = appliedMm × zoneAcres / totalAcres`.
- **Verdict:** no longer reproduces — source-verified. Not counted as an open finding.
- **Regression (positive):** a two-equal-zone field with no VRI record receives `appliedMm` effective water in each zone (not `appliedMm/2`) and rights are charged once for `appliedMm × fieldAcres`.
- **Regression (negative):** zone factors of 0.5 each yield half effective root-zone water *because the agent set 0.5*; no additional acreage haircut appears.

---

## F27-02 — [High] Provider schemas under-advertise the core arguments of VRI, fertigation and sensor irrigation

- **Where:** `src/farmbench/tools/registry.ts#mutationToolArgKeys` (L392–413) — `argWords(key)` word-matching against `${description} ${name} ${action}`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (L297–325) and `#COMMON_TOOL_ARG_KEYS` (L1199–1357) do contain the keys, but `fallbackInputSchema` (registry.ts L435–465) drops them.
- **Why:** this fails the "Exposed" gate — *"exported schema admits every handler action, argument, alias, and required alternative"*. Concretely:
  - `set_variable_irrigation` (`crop-animal-expansion.ts:253–288`) provider schema omits `rates` and `field_id` (description never says "rate" or "field"); handler reads both.
  - `schedule_fertigation` (`crop-animal-expansion.ts:349–443`) omits `mm`, `productId`, `rateLbPerAcre` (description says "irrigation and fertilizer orders", never "mm"/"product"/"rate").
  - `schedule_irrigation` (`crop-animal-expansion.ts:294–343`) omits `field_id` and `mm`.
  - Dispatcher validation still accepts them through the broad domain `validationSchemaFor` (registry.ts L260–279, L882–885), so they are direct-call reachable but not schema-discoverable — a schema-driven provider cannot express the persona's whole precision-water strategy without guessing undeclared keys.
- **Exact fix:** in `src/farmbench/tools/registry.ts`, extend `mutationToolArgKeys` with an explicit per-tool allowlist (e.g. `MUTATION_REQUIRED_ARG_KEYS: Record<string, readonly string[]>`) seeded from `handlerArgSurfaceFor(name, {strict:true})` and `REQUIRED_TOOL_ARGS`, so every key in the audited handler surface is retained even when the description omits its word. Concretely add `{ set_variable_irrigation: ['fieldId','field_id','rates'], schedule_fertigation: ['fieldId','field_id','mm','productId','product_id','rateLbPerAcre'], schedule_irrigation: ['fieldId','field_id','mm'] }` to that allowlist and keep `aliasExpandedSchema` parity. Do not relax `additionalProperties:false` or the ignored-argument policy.
- **Positive regression:** `exportToolSchemas()` entries for the three tools each include exactly the listed keys (both alias spellings), and a call using them validates at `validateToolArgs` and reaches the handler.
- **Negative regression:** a call omitting `rates` / `productId` still receives `VALIDATION_ERROR` with a named path (never a silent no-op or a defaulted 5 mm/0 rate), and unknown keys are still refused/echoed per policy.
- **Evidence class:** source-verified.

---

## F27-03 — [High] Winterisation fee posts before the order can bind; a retry charges again

- **Where:** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` — cash/ledger post at L2511–2553 (6,000c at L2526), activation at L2561–2573, stamp at L2583; `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` L1232–1254 (stamp only; explicitly never charges).
- **Why:** with `machineId` + `operatorId` supplied, `maybeActivationCropWorkOrder(requireRunnable:false)` can return `QUEUED` or an implementation/capability failure; the field then has `winterised === false`, so the `ALREADY_CONTAINED` guard at L2499–2510 does not fire on a retry and a second 6,000c is debited. Omitting both ids skips activation and stamps directly (L2574–2597), so the fee can also bypass equipment binding entirely.
- **Exact fix:** key the close-out fee once per field-year (mirror `burstIrrigationRepairOnceKey`) — add a persisted marker such as `winterise:<fieldId>:<yearIndex>` on `programsState.applications` or a dedicated `water.winterisationCharges` set; check it before L2511, and post the fee only after the order completes/stamps. On failed or queued activation return `chargePosted:false`, the fee quote, and `enablingTool:'start_work_order'`/`activate_work_order` without touching cash. Keep `applyWinteriseCompletion` as the single stamp writer.
- **Positive regression:** one winterise call on an irrigated field before day 280 stamps the field and produces exactly one balanced 6,000c `utilities`/`cash` entry.
- **Negative regression:** a call whose machine binding fails leaves cash unchanged and the field unstamped; an immediate retry does not post a second charge; a dryland field returns `NO_IRRIGATION_SYSTEM` with no fee.
- **Evidence class:** source-verified. Historical lead: prior `irrigation-winterisation-farmer` audit W1 (same mechanism).

---

## F27-04 — [Medium] Winterisation overdue alert fires on dryland fields; enabling hint is a dead end

- **Where:** `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` L1275–1293 (alert `winterisation:${field.id}`, high severity, `enablingTool:'winterise_irrigation'`). Contrast the correct predicate at L1361–1367.
- **Why:** the alert is gated only by `winterisationStatus`, which is true for any field past day 280 without a current-year stamp. A dryland field with no water right and no pivot therefore raises "irrigation is not winterised… call winterise_irrigation", but `createWinteriseIrrigationWorkOrder` refuses it with `NO_IRRIGATION_SYSTEM` (`registry-work-orders.ts:2459–2472`). Materially misleading and wastes one of the bounded eight alert slots.
- **Exact fix:** in `observe-alerts.ts` L1275, add the same gate used at L1361: `const hasSystem = hasIrrigationSystem({...(state.water ? {water:state.water} : {}), fieldId: field.id, ...(field.pivotUniformityPct !== undefined ? {pivotUniformityPct: field.pivotUniformityPct} : {})}); if (winter.overdue && hasSystem) { …push alert… }`. Optionally include the field ids in the alert data.
- **Positive regression:** an irrigated field with a right and no stamp on day 281 raises exactly one high-severity winterisation alert naming a registered tool that accepts the field.
- **Negative regression:** a dryland field (no right, no pivot) at day 300 raises no winterisation alert, and no alert names a tool that would refuse `NO_IRRIGATION_SYSTEM`.
- **Evidence class:** source-verified. Historical lead: prior W3.

---

## F27-05 — [Medium] A hard freeze before day 280 cannot burst an unwinterised system

- **Where:** `src/farmbench/engine/water-rights.ts#winterisationStatus` L1068–1075 (`overdue: !winterised && input.day > WINTERISATION_DEADLINE_DAY`) and `#burstPipeOutcome` L1093–1102 (`if (input.winterised || !input.overdue || !input.coldSnap) return failed:false`).
- **Why:** `overdue` is the calendar term and wins before `coldSnap`; an irrigated field that is unwinterised but meets a genuine hard freeze on day 200 never bursts and pays no 65,000c, circumventing the priced close-out incentive. The deadline is a compliance date, not a physical freeze threshold.
- **Exact fix:** change the gate to `if (input.winterised || !input.coldSnap || !(input.overdue || input.hardFreeze)) return failed:false`, derive `hardFreeze` from the Night `tMinC` against a published `BURST_HARD_FREEZE_THRESHOLD_C` constant in `water-rights.ts`, and have `winterisationStatus` additionally publish `hardFreezeRisk` and the threshold so the status tool/observation can warn before the freeze. Keep `clearBurstFromField` and the once-keyed repair charge unchanged.
- **Positive regression:** an unwinterised irrigated field with `tMinC < threshold` on day 200 bursts, posts 65,000c once and sets a 21-day irrigation lock that `PIPE_BURST_ACTIVE` refuses until `repair_burst_pipe`.
- **Negative regression:** a winterised field, or an unwinterised field on a mild night, never bursts; an early freeze alone cannot double-charge.
- **Evidence class:** source-verified. Historical lead: prior F3 (still present).

---

## F27-06 — [Medium] `checkIrrigationFeasibility` trusts a caller-supplied drought severity

- **Where:** `src/farmbench/engine/water-rights.ts` — `IrrigationFeasibilityInput.droughtSeverity?` (L689) used at L828 as `clamp(input.droughtSeverity ?? 0, 0, 1)`.
- **Why:** the well-capacity drought cut is the only transient capacity discount; a direct caller can pass `0` to raise deliverable mm above the state-derived cap. Both public callers are safe (`field-work-irrigation-gates.ts:73` and `observe-alerts.ts:3831` pass `droughtSeverityForState(state)`), so this is a defense-in-depth/caller-trust gap, not a demonstrated public-surface exploit.
- **Exact fix:** remove the `droughtSeverity` input from `IrrigationFeasibilityInput` and resolve it internally via an injected `state: FarmState` parameter (or brand the argument as `ignored` and always call `droughtSeverityForState(state)` inside the helper). Mirror the change in `field-work-irrigation-gates.ts:73` and `observe-alerts.ts:3821–3831` so both omit the argument.
- **Positive regression:** under an active high-severity drought, feasibility returns the same `capacityMm` as `wellCapacityMm(well, acres, droughtSeverityForState(state), sourceType)` minus already-pumped depth.
- **Negative regression:** passing `droughtSeverity: 0` (or NaN/negative) cannot increase `capacityMm`; the boundary `WELL_CAPACITY_EXCEEDED` code and `suggestedMm` remain unchanged for honest callers.
- **Evidence class:** source-verified. Historical lead: prior drought F3.

---

## F27-07 — [Medium] `get_water_status` projected-energy advisory is unreachable through validated arguments

- **Where:** `src/farmbench/tools/registry/water.ts#get_water_status` reads `plannedMm`/`plannedAcres` (L127–128) and computes `projectedEnergyCostCents` (L261–307), but as a read tool its validation schema is the narrowed paging/id set from `registry.ts#readToolArgKeys` (L346–389) via `validateToolArgs` (`runner/tool-validation.ts:290`, `aliasExpandedSchema` for reads).
- **Why:** a validated caller cannot supply the two arguments, so the handler always takes the `undefined` branch and never publishes the energy estimate the description implies. Material agent friction for a persona that tracks energy cost.
- **Exact fix:** add `plannedMm` and `plannedAcres` to `READ_ARG_ALLOWLIST` (or `ENV_READINESS_ARG_KEYS` with the handler surface recorded) in `src/farmbench/tools/registry.ts`, and declare both as finite non-negative numbers in `toolArgSchema` (`input-schema-fallbacks.ts`). Keep the value labelled `projectedEnergyAdvisory: true`.
- **Positive regression:** `get_water_status {plannedMm: 10, plannedAcres: 40}` returns `projectedEnergyCostCents` matching `irrigationEnergyCostCents` for the field's well and tariff.
- **Negative regression:** the same call without the arguments returns no projected field (no fabricated default), and an unknown key still fails `VALIDATION_ERROR`.
- **Evidence class:** source-verified.

---

## F27-08 — [Medium] `applyIrrigateCompletion` has no in-function idempotency guard

- **Where:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` — event `IRR-${order.id}` appended unconditionally (L1938–1953), `usedMl` incremented unconditionally (L1933–1937), cash debited unconditionally (L2082–2088). Dedup invariant exists at `invariants-sensing-marketing-water.ts:417`.
- **Why:** a repeated direct completion of the same order would duplicate the event ID (throwing the invariant), double-count the annual right and double-debit cash. Normal public flow is single-shot because `scheduler/index.ts:2675` settles only `status === 'complete'`, so this is a guard-path hazard rather than a demonstrated public money mint.
- **Exact fix:** at the top of `applyIrrigateCompletion`, return `state` unchanged when `(state.water?.irrigationEvents ?? []).some(e => e.id === \`IRR-${order.id}\`)`; alternatively introduce a once-key helper mirroring `burstIrrigationRepairOnceKey` and use it for the event append, `usedMl` and ledger posting together. Keep the deterministic event id.
- **Positive regression:** the first completion posts one event, one `usedMl` delta and one  balanced ledger entry.
- **Negative regression:** calling the same order id twice produces byte-identical state to one call (no second event, no second debit, no invariant throw).
- **Evidence class:** source-verified.

---

## F27-09 — [Low] Water structural invariants omit VRI settlement, frost and burst stamps

- **Where:** `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` (L71–82) / `#assertWater` (L359–432) validates rights, wells, events and last-irrigation only. `field-state.ts:208–267` declares `frostGuardOrdinal`, `frostGuardSurvivalFactor`, `vriSettlement`, `winterisedYearIndex/Day`, `burstUntilDay`, `burstCostPosted`; `water-operations.ts:38–120` declares `extendedSystems.waterOps.frostArms`. Partial checks exist at `invariants-extra.ts:133–147` (VRI rates) and `:1337–1358` (frost arms) and `invariants-foundation.ts:126` (winterised date), but not in this named authority.
- **Why:** the "Settled and durable" gate expects the named invariant to cover the loop's persisted state; drift between split modules could let a malformed `vriSettlement` or burst stamp reach a tick.
- **Exact fix:** extend `assertWater` (or add `assertIrrigationSeams(state)` called from L78) to check: unique `vriSettlement.zoneId`s, finite non-negative `appliedMm/effectiveMm/acres` with `effectiveMm ≤ appliedMm × 1.5 + ε`; `frostGuardOrdinal` as an optional safe integer with `frostGuardSurvivalFactor ∈ [0,1]`; `burstUntilDay` optional safe integer with `burstCostPosted` boolean consistency; `frostArms` length ≤ 24 and unique ids (reuse the constants from `water-operations.ts`).
- **Positive regression:** a valid settled field with zones, a frost guard and a repaired burst passes `assertStateInvariants` and survives a tick/phase/year boundary.
- **Negative regression:** a duplicated zone id, `effectiveMm > appliedMm×1.5`, or a non-integer `burstUntilDay` throws a typed invariant error before settlement.
- **Evidence class:** source-verified.

---

## F27-10 — [Low] `frostHarvestGateForField` has no external production caller

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (L810–842) — internally calls `frostHarvestGate` + `assertFrostHarvestGateParity`, but grep finds no import/call site outside the definition. Live harvest gating uses `frostHarvestGate` directly in `registry-work-order-harvest.ts:533/874` and `registry-work-orders.ts:1087`. `lat.md/weather.md:27` claims water operations delegates through this helper.
- **Why:** doc/source drift; the perennial-block fallback (`field.perennialBlock?.cropId`) implemented in the helper is never reached from a public tool path.
- **Exact fix:** call `frostHarvestGateForField(field, forecastMinC, override)` from `src/farmbench/tools/registry-work-order-harvest.ts` at L533 and L874 (and from `registry-work-orders.ts:1087` where a field is available) instead of the raw `frostHarvestGate({cropId,…})`, and keep `assertFrostHarvestGateParity` as the internal check. If the intent is advisory-only, mark the helper `@deprecated` in `lat.md/weather.md` instead.
- **Positive regression:** a pure perennial-block field (no annual stand) receives the same frost verdict through `harvest_field` as an annual stand of that crop.
- **Negative regression:** annual-stand harvest verdicts remain byte-identical and parity assertions still pass.
- **Evidence class:** source-verified.

---

## F27-11 — [Low] Caller-input notice mislabels engine-created effect keys as ignored

- **Where:** `src/farmbench/engine/water-rights.ts#WATER_CALLER_INPUT_HANDLING` (L1542–1551) declares `pivot_uniformity`/`growth_stage` "refused"; `resolveIrrigationCallerInputs` (L1656–1671) echoes `growthStage`/`uniformityPct` into `ignoredArgs`, and notice `WATER_CALLER_INPUT_IGNORED` (L2030–2051) reports them as ignored — yet `resolveIrrigationAuthority` uses those same values as fallbacks when persisted `field.pivotUniformityPct`/`cropStand.stage` are absent (L1857–1869).
- **Why:** no settlement value is forged (persisted state wins when present), but an agent is told its value was discarded while it actually influenced delivery on unmetered/no-stand fields — materially confusing disclosure.
- **Exact fix:** in `resolveIrrigationCallerInputs`, do not classify the engine-created effect keys as ignored when `resolveIrrigationAuthority` consumes them; report them as `usedAsFallback` with `authority: 'effectData'`, and update `WATER_CALLER_INPUT_HANDLING` to read `'fallback_when_unmetered'` instead of `'refused'`. Keep genuine caller price/grade/permit keys refused.
- **Positive regression:** an unmetered field whose order effect supplies `uniformityPct` shows `usedAsFallback` in the receipt and the resulting `deliveryFactor` matches that value.
- **Negative regression:** when persisted state exists, the engine value wins and no `usedAsFallback` entry appears; caller-supplied price/grade keys remain in `ignoredArgs`.
- **Evidence class:** source-verified.

---

## F27-12 — [Low] Frost-arm eligibility can be steered by caller `forecastMinC` / `targetDay`

- **Where:** `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` `frost` case L113–156 — `targetDay` and `forecastMinC` come from the call, and `frostProtectionEligibility` (water-rights.ts L1409–1425) gates the 18,000c purchase on `forecastMinC <= hardiness + 3` when supplied, defaulting to `dailyWeather(seed, forecastDay).tMinC`.
- **Why:** a caller can claim a colder forecast to buy an arm on a night that will not actually freeze (or choose a later target day), paying for protection that cannot earn a guard; `advanceWaterOpsNight` still resolves on real `tMinC`, so there is no money mint, only mispriced advice and a possible wasted 18,000c. `AUDITED_TOOL_ARG_KEYS` marks both keys honoured, so this is intentional-but-risky disclosure rather than hidden state.
- **Exact fix:** keep both keys but mark them explicitly `advisoryOnly` in `frostProtectionEligibility` use: always compute eligibility from `dailyWeather(seed, targetDay).tMinC`, and echo caller `forecastMinC` in `ignoredArgs` with a note that the Night uses actual weather. Alternatively clamp caller `forecastMinC` to a published band around the seeded forecast.
- **Positive regression:** a frost arm bought on a genuinely cold seeded night passes eligibility and resolves at Night against that night's `tMinC`.
- **Negative regression:** a caller-supplied artificially cold `forecastMinC` on a mild night cannot pass eligibility and return a survival guard; the 18,000c is not spent on an ineligible arm.
- **Evidence class:** source-verified.

---

## Verified working (no finding)

- Rights: catalog price/capacity (`water.ts:368–372`), no caller price, annual cap carried across re-buy (`water-rights.ts:330`), ledger balanced (water.ts L462–470), right NAV with expiry haircut (`scoring.ts:390–403`).
- Order-time gates: `assertIrrigationOrderGates` L26–137 (failed well/pump, feasibility, setbacks, 3rd-breach escalation) shared by all three irrigation entrances.
- VRI: full-depth settlement and bounded factors (`variable-irrigation.ts:101–165`, fixed since prior audit); no saved-water double count.
- Fertigation: two orders from one state with true atomic rollback (`crop-animal-expansion.ts:355–441`).
- Frost: same-day Night resolution on actual seeded `tMinC`, stronger previous guard preserved (`water-operations.ts:463–541`).
- Settlement: soil water → ET/Ky yield chain live (`agronomy.ts:182–197, 1941–2014`; `yield.ts:312–328`), pumping energy posted once per completion, sale outlets share one persisted lot-quality/lien gate.
- Observation: `fieldDecisionProjection.waterService` built from persisted truth with `settlementInput: false` (`observe-alerts.ts:3843–3882`).
- Registration: no duplicate tools; `TOOL_BY_NAME` throws on duplicates (`registry.ts:908–917`); all target tools provider-visible with correct phase.
