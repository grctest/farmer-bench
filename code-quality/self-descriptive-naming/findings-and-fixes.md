# Findings and fixes — self-descriptive naming

Severity-ranked, source-verified findings from a read-only naming audit of FarmBench. Every symbol was opened in source and its callers traced across `src/`, `tests/`, `lat.md/`, and the API manifest before a rename was proposed. **All fixes below are proposals only — no repository file was changed.** The intended `bun run check`, full `bun test`, and `lat check` runs were blocked by environment issues documented in [step-6-validation.md](step-6-validation.md); the passing probes (types, lint, arch, catalog, api, reference, golden) establish the behavior baseline that a later implementation must preserve.

## Summary table

| ID | Severity | Finding | Step |
|---|---|---|---|
| F-01 | **High** | NAV soil factor uses `n`/`p`/`k` for normalized nutrient sufficiency ratios, not nutrient masses. | 1, 2 |
| F-02 | **High** | `ImageryValues.vigour/moisture/nitrogen` are `0..1` indices whose bare names invite a percent/physical-unit reading. | 1, 2 |
| F-03 | **High** | `DomainCapability.enabled`/`present` are subject-less booleans; a complete rename conflicts with untouchable `agent-*` probes. | 1, 3 |
| F-04 | Medium | `validity/exploits.ts#result` is a function literally documented as "Result."; `riskCarrying` is a subject-less flag. | 1, 3, 4 |
| F-05 | Medium | `AutomationRuleState.enabled` has no predicate subject; must not drag the agent-facing `set_automation` arg along. | 3, 5 |
| F-06 | Medium | `preflightModels(..., enabled)` reads `if (!enabled) return {}` without saying what is off. | 3 |
| F-07 | Medium | Wood lactation parameters `b`/`c` are opaque locals in a documented `a·t^b·e^(-c·t)` formula. | 1, 2 |
| F-08 | Medium | `handleParasiteActions` names the mechanism, not its conditional-mutation effect; a `lat.md` wiki link names it. | 4, 5 |
| F-09 | Low | `marketReport.enabled` is constant `true`; three optional-seam `enabled` fields are presence markers, mostly unread. | 3 |
| F-10 | Low | Four single-letter locals (`t`, `v`, `z`, `p`) in calibration, weather, and perf code hide one-word roles. | 1 |
| F-11 | Info (verified working) | All section-4 anchors and the `core/money.ts` / `core/units.ts` vocabularies are already effect- and unit-named; no rename required. | 2, 4 |

---

## F-01 — High — normalized nutrient ratios named `n`, `p`, `k` in NAV scoring

- **Evidence:** `src/farmbench/engine/scoring.ts:280-305` computes `const n = bounded(soil.nitrogenKgHa, 0, 3 * SOIL_N_REFERENCE_KG_HA, SOIL_N_REFERENCE_KG_HA) / SOIL_N_REFERENCE_KG_HA;` and identical `p`/`k` from `phosphorusKgHa`/`potassiumKgHa`. They are dimensionless ratios centred on 1.0, then combined as `((n + p + k) / 3) * compaction * stone` into `soilQualityCents` (`:275,307-309`) which prices every field into `computeNav`. The sibling names in the same fold (`acres`, `compaction`, `stone`, `soilQualityCents`) are all self-describing; `lat.md/scoring#NAV and outcomes` and `lat.md/crops#Soil` provide the domain vocabulary.
- **Effect:** the three abbreviations sit directly below `soil.nitrogenKgHa`, so a reader can reasonably treat `n` as kg/ha rather than a 0..1 sufficiency index. Because the values are clamped and divided, a future edit that uses them on the wrong scale would silently change NAV and golden hashes.
- **Fix:** in `src/farmbench/engine/scoring.ts`, rename `n` → `nitrogenSufficiencyRatio` (`:280`), `p` → `phosphorusSufficiencyRatio` (`:287`), `k` → `potassiumSufficiencyRatio` (`:294`), and their uses at `:305`. Optionally rename `factor` (`:303`) → `soilQualityFactor` to name what it multiplies into `soilQualityCents`. Locals only: no call sites outside the function, no export, no API-manifest change. Re-run golden + reference checks.

## F-02 — High — imagery indices named as if they were measured quantities

- **Evidence:** `src/farmbench/engine/imagery.ts:54-59` declares `ImageryValues { vigour, moisture, nitrogen }`. Production truth at `:128-132` is `vigour: clamp(cumulativeQuality)`, `moisture: clamp(soil.waterMm / 100)`, `nitrogen: clamp(soil.nitrateNitrogenKgHa / 100)` with `clamp` restricting to `[0,1]` at `:134-135`; noisy readings at `:136-149` stay in the same range. `imageryAdvice` at `:205-212` uses them as factors (`1.1 - nitrogen * 0.4`, `1.2 - moisture * 0.5`). The key `'vigour'` is enumerated as a persisted key at `src/farmbench/engine/state/invariants-extra.ts:1285`. The glossary and `lat.md/core-primitives#Units` require percentages to say `Pct` and quantities to carry units — none of these three does.
- **Effect:** `moisture` most invites misuse: elsewhere the codebase distinguishes `soil.waterMm` and `relativeHumidityPct`, so an agent-facing value called `moisture` can be read as either. All three feed real per-zone irrigation multipliers via `applyImageryPrescription` (`:215+`), so a scale mistake changes physics, not just a display.
- **Fix:** rename the interface fields to `vigourIndex`, `moistureIndex`, `nitrogenIndex` at `imagery.ts:55-59`, and update the truth literal (`:128-132`), noisy literal (`:136-149`), and `imageryAdvice` reads (`:208,210`); enrich the interface comment with "Purpose: noisy 0..1 index readings. Sync: must stay clamped to [0,1] and match persisted keys." Decide separately whether to rename `ImageryValues` → `ImageryIndexReadings`. **Keep the persisted JSON keys unchanged** via an explicit mapping unless a state migration is authorized — see [step-5-complete-the-rename.md](step-5-complete-the-rename.md). `lat.md/crops#Precision imagery and decision support` links `orderImagery`/`imageryAdvice`/`applyImageryPrescription` by name, none of which change.

## F-03 — High — `DomainCapability.enabled` / `.present` and the untouchable-probe conflict

- **Evidence:** `src/farmbench/engine/active-domains.ts:40-46` declares `DomainCapability { domain, enabled, present, note }`. `enabled` is derived from `activeDomains(state).includes(domain)` via a local helper named `has` (`:52`), and the literals at `:54-106` set both flags. Consumers read `if (capability.enabled && !capability.present)` (`:112`) and `if (!capability.enabled || capability.present) continue;` (`src/farmbench/engine/observe-alerts.ts:856-857`); `assertDomainCapabilities` is called from `facade.ts:155,211,271`. The intended sentence is "an active domain whose proving state is missing".
- **Effect:** `enabled && !present` does not read as a predicate and the two flags look interchangeable (two probes in fact compare `c.enabled === c.present`). A reader can miss that `present` is the invariant's evidence check, not a duplicate of `enabled`.
- **Fix:** rename `enabled` → `isActive` and `present` → `hasStateEvidence` in the interface (`:41-46`), all seven literals (`:54-106`), and the two conditions (`active-domains.ts:112`, `observe-alerts.ts:856-857`); rename local `has` → `isDomainActive` (`:52`). Update `tests/unit/engine/crop-animal-expansion.test.ts:607`. **Blocker:** `agent-extra-readiness/interaction/domain-activation-tick-set-farmer/probes/probe.ts:25` and `probes/probe-midseason.ts:43,55` read `c.enabled`/`c.present` and are `agent-*` outputs that the scope guardrail forbids editing. Keep deprecated readonly aliases `enabled`/`present` on `DomainCapability` until explicit authorization to update those probes exists; this is why the rename is documented, not applied. `lat.md/state-model#Active domains` links `domainCapabilityMap` (name unchanged), so its wiki links need no edit.

## F-04 — Medium — `result()` builds an `ExploitResult`; `riskCarrying` is a subject-less flag

- **Evidence:** `src/farmbench/validity/exploits.ts:330-346` defines `/** Result. */ function result(botId, profitCents, detail, riskCarrying = false): ExploitResult` which computes `marginHeld: profitCents <= allowed`. It is invoked 17 times at `:436-521` (e.g. `result('null', -1, 'no actions leave the farm on pure upkeep drag')` at `:436`). `CONTRIBUTING.md` explicitly says a comment that merely restates its symbol must be enriched in place, not deleted.
- **Effect:** a generic `result` collides conceptually with the dozens of `const result = ...` locals in the dispatcher, runner, and tools, and the doc comment carries zero purpose/owner/sync information. `riskCarrying` does not read as a question in the ternary that selects the margin rule.
- **Fix:** rename `result` → `buildExploitResult` (`:331` + all 17 call sites `:436-521`), rename `riskCarrying` → `carriesRisk` (`:335,337`), and enrich the comment: "Builds one `ExploitResult` and applies the zero-profit margin rule. Purpose: canonical pass/fail record per probe. Owner: validity/exploits.ts. Sync: margin constants must track `MARGIN_RULE_MAX_PROFIT_CENTS` / `RISK_CARRYING_MARGIN_CENTS`." Private function: no barrel, export, or API-manifest change.

## F-05 — Medium — `AutomationRuleState.enabled` lacks a predicate subject; tool arg must stay fixed

- **Evidence:** `src/farmbench/engine/state/advanced-systems-state.ts:366-377` declares `AutomationRuleState { id, kind, fieldId?, herdId?, enabled, triggerPct?, amount?, ... }`. Readers: `src/farmbench/engine/automation.ts:75` (`if (!rule.enabled) continue;`) and `src/farmbench/engine/state/invariants-advanced-systems.ts:188` (`typeof rule.enabled !== 'boolean'`). Writers use `enabled: true` at `src/farmbench/tools/registry/operations.ts:356`, and `:304,315,364` use the agent-facing `input['enabled']` / `data.enabled`. `lat.md/scheduler#Standing night automations` links `AutomationRuleState` and describes rules as "enabled".
- **Effect:** `if (!rule.enabled) continue` does not say what is enabled; the state field and the tool argument share a name but have different compatibility constraints, so a blind find/replace would change the provider-facing `set_automation` schema.
- **Fix:** rename only the state field to `isEnabled` at `advanced-systems-state.ts:371`, `automation.ts:75`, `invariants-advanced-systems.ts:188`, and the construction at `operations.ts:356`; keep `input['enabled']` and `data.enabled` at `operations.ts:304,315,364` unchanged and map at that boundary. Reword the prose in `lat.md/scheduler.md:49` ("applies rules whose `isEnabled` is true") while leaving its wiki links intact. Because `automation.rules` is persisted, keep the serialized key `enabled` via an explicit mapping unless a migration is authorized.

## F-06 — Medium — `preflightModels(..., enabled)` hides what is disabled

- **Evidence:** `src/farmbench/season/orchestration.ts:491-499`: `async function preflightModels(attempts, resolveAdapter, enabled: boolean, timeoutMs, signal)` begins `if (!enabled) return {};`. Its own doc at `:486-490` explains the flag means "do model preflight (credentials, listing, tool capability) without sending a probe prompt". Single call site: `orchestration.ts:236`.
- **Effect:** `if (!enabled)` forces the reader back to the function doc to learn which subsystem the flag gates; the name cannot be understood at the declaration.
- **Fix:** rename the parameter to `shouldPreflight` at `orchestration.ts:494` and `:236`, yielding `if (!shouldPreflight) return {};`. Private function; no export or manifest change.

## F-07 — Medium — Wood lactation shape parameters named `b` and `c`

- **Evidence:** `src/farmbench/engine/calibrated-livestock.ts:138-156` documents `Y(t) = a * t^b * e^(-c*t)`, then declares `const b = 0.2; const c = 0.0035;` (`:149-150`) used in `peakDay = b / c`, `shapeAtPeak = peakDay ** b * Math.exp(-c * peakDay)`, and `shape = dayInMilk ** b * Math.exp(-c * dayInMilk)` (`:153-155`).
- **Effect:** the formula is legible only to a reader who already knows Wood's curve; `b`/`c` carry no role or unit at their declaration, and a swapped edit would move the calibrated peak (days 50–60 per the doc) without failing any type check.
- **Fix:** rename to `woodShapeB` and `woodDecayC` (or `lactationPeakShapeB`/`lactationDecayC`) at `:149-150` and `:153-155`; extend the existing comment with "Purpose: shape parameters putting the calibrated peak inside days 50–60. Sync: changing either requires re-checking the peak target." Local consts; `lat.md/livestock#Dairy and processing` links `woodLactationYieldLbPerDay` (unchanged).

## F-08 — Medium — `handleParasiteActions` names the mechanism, not the effect

- **Evidence:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts:21-34` documents "Handles FEC/drench/footbath/fly-control/housing-check/programme-status. Returns null when the action is not a parasite action" and exports `handleParasiteActions(...): ToolInvocationResult | null`. Imported and called at `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:61,81`. `lat.md/tool-plumbing.md:11` names it in a wiki link: `[[src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions]]`.
- **Effect:** "handle" says nothing about the return contract; the `null` branch is the surprising part and is exactly what a name should surface. The wiki link means a source-only rename would leave a dangling `lat.md` reference.
- **Fix:** rename to `tryApplyParasiteAction` at `registry-livestock-parasites.ts:26`, update the import/call at `registry-livestock-husbandry.ts:61,81`, and update the wiki link at `lat.md/tool-plumbing.md:11`. Keep the `// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]` backlink at `registry-livestock-parasites.ts:21` above the renamed function.

## F-09 — Low — `enabled` flags that are constant or presence-only

- **Evidence:** `src/farmbench/engine/observe.ts:795-799` declares `marketReport: { enabled: boolean; appliedReports: number }` but `:1170-1177` emits `enabled: true` whenever the `marketRhythm` seam exists — the slice's presence is the actual signal. `src/farmbench/engine/state/types.ts:303-304,410` declares `transactionFriction?: { enabled: boolean }`, `autoResume?: { enabled: boolean }`, `pausedOrderCarryover?: { enabled: boolean }`; production reads `market-system.ts:574,590` test only seam presence, while `scheduler/index.ts:758,1050` do read `pausedOrderCarryover?.enabled` (`=== false` / `!== false`). No writer for these three seams exists in `src/`.
- **Effect:** a boolean that can never be `false` (or is never read) teaches readers to ignore the name, which erodes trust in the real predicates around it.
- **Fix:** rename `observe.ts:797,1174` to `isActive` and document that presence is the signal; rename `pausedOrderCarryover.enabled` → `isEnabled` at `state/types.ts:410` plus the two real reads at `scheduler/index.ts:758,1050`. For `transactionFriction.enabled` and `autoResume.enabled` (`state/types.ts:303-304`), either rename to `isEnabled` in the same persisted-shape migration or mark them presence-only in the interface comment. `Observation` is provider-facing, so any serialized key change needs a deliberate version decision.

## F-10 — Low — four single-letter locals with one-word roles

- **Evidence:** `src/farmbench/engine/calibrated-finance.ts:455` `const t = CALIBRATED_LENDERS.denialTriggers` (used at `:465,468`); `src/farmbench/engine/livestock-depth.ts:270` `const v = windKmh ** 0.16` in the NWS wind-chill formula (`:262-271`); `src/farmbench/engine/weather.ts:213-216` `let z = state` as the splitmix32 mixing word (doc `:199-205`); `src/farmbench/validity/performance.ts:285` `const p = percentiles(samplesMs)`.
- **Effect:** low blast radius (all local), but each hides a role that a one-word name would make obvious in a dense numeric block.
- **Fix:** rename to `denialTriggers`, `windTerm`, `mixedWord`, and `percentileValues` respectively at the cited lines and their same-function uses. No cross-module call sites.

## F-11 — Info (verified working, no fix required)

- `src/farmbench/engine/scoring.ts#scoreFarmRun` (`:641-676`) returns `FarmScoreBreakdown` with `openingBases`/`terminalBases`, `profitCents`, `profitable`, `outcome` — effect-named and dual-basis explicit ([[lat.md/scoring#NAV and outcomes]]).
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`:89-129`) asserts a fixed ordered set of domain invariants — [[lat.md/simulation#Farm state and invariants]].
- `src/farmbench/engine/observe.ts#buildObservation` (`:1066`) and `src/farmbench/engine/facade.ts#navSnapshot` (`:299-310`) state their products; `navSnapshot` returns `{ navCents, navBasis }` with the basis travelling alongside the number — [[lat.md/design-decisions#Design decisions#Immutable state]].
- `src/farmbench/runner/dispatcher.ts#isSuccessfulEnvelope` / `#isFailedEnvelope` (`:346-357`) are predicate-named type guards over `ToolEnvelope`; both are exported in the API manifest (`api-manifest.json:587`) — [[lat.md/public-api#Tool envelopes]].
- `src/farmbench/core/money.ts#Money` (`:6`) is a branded integer-cents type with `moneyFromCents`, `formatCents`, `allocateMoney`; `src/farmbench/core/units.ts` pairs every conversion with unit-bearing names and a canonical table — [[lat.md/core-primitives]]. Generic `value` parameters in these helpers carry a `name` argument used in diagnostics and are acceptable.
- No rename proposed for any of these; they are the reference style for the fixes above.

## Recommended fix order

1. **F-01, F-02** — fix the two scale-hidden numerics first; they sit in physics/scoring paths where a misread is most costly.
2. **F-03** — resolve the `agent-*` probe conflict, then add predicate aliases; do not break the probes.
3. **F-04, F-06, F-07, F-10** — local renames with no API or persistence impact; safe to batch.
4. **F-05, F-08** — cross-boundary renames: map the tool arg at the boundary (F-05) and update the `lat.md` wiki link / `@lat` backlink pair (F-08).
5. **F-09** — last, because it is the only group that changes provider-visible and persisted shapes; decide the compatibility policy before touching keys.
6. **F-11** — no work. After each batch re-run types, lint, `bun run check`, `lat check`, api:check, golden, and reference:check; the hashes in [step-6-validation.md](step-6-validation.md) must stay identical.
