# Verification — rabbit

## Evidence classes used

- **source-verified** — claim derived by direct read of current source or a required design doc; arithmetic shown explicitly where used.
- **historical** — the prior report in this folder, consulted only after source findings were formed; never used to establish current status.
- **committed-artifact** — none used as proof of current behaviour (dated artifacts are evidence of a past state, not today's source).
- **runtime-probed** — **none**. No dispatcher probe, no `bun test`, no check chain, no live model/provider call.

## Probe policy statement

The prompt makes a fixed-seed public-dispatcher probe optional only with explicit operator authorization, and the operator forbids tests to save compute. **No runtime probe was performed.** All success/reachability claims are static file/symbol evidence; anything requiring an actual dispatch (e.g. "a correct agent can reach terminal state") is reported as **not re-probed / not verifiable**, never as runtime success.

## What was checked (source-first)

- **Required docs:** all focus docs — `lat.md/precision-agronomy.md` (Vertebrate pests, Seeded pressure), `lat.md/crops.md` (Yield and harvest, Engine-authoritative settlement), `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` (the implementation map), plus root `README.md` and `CHANGELOG.md`; wildlife references in `lat.md/environmental-systems.md`, `lat.md/invariants.md`, `lat.md/state-seams.md`, `lat.md/crop-operations.md` and `lat.md/web-client.md` were checked by grep. `lat.md/tests/**` and `lat.md/.cache/**` were excluded, and `plans/`/`deferred/` were not used for status.
- **Registry/dispatch:** `tools/registry.ts` — `TOOL_REGISTRY` single `wildlifeToolEntries` spread (155), `TOOL_BY_NAME` duplicate guard (908–917), `isAgentAdmitted`/`providerVisibleTools` (962–970), `availableToolsForState` (1054–1088), `exportToolSchemas`; `registry/wildlife.ts` three entries (orders 91.1/91.2/91.3, phases M/A/E and `*`); `runner/dispatcher.ts` normalization → validation → handler → code classification (1361–1362, 1555–1584); `tools/tool-codes.ts` registration of every wildlife code.
- **Engine:** `engine/wildlife.ts` read in full — profiles, controls, caps, `wildlifePressure`, `wildlifeObservation`, `controlEfficacy`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeDamageRemainingForSpecies`, `wildlifeFieldFactor`, `recordWildlifeObservation`, `installWildlifeControl`, `observedWildlifePressureStatus`, `wildlifeAlerts`; `engine/pests.ts#economicThresholdPressure`; `engine/agronomy.ts` `fieldPestQuality` (1021–1108), call site (1691–1755), telemetry (2033); `engine/phenology.ts#advanceStand`/`dailyQualityProduct` (781–844); `engine/tick.ts#runTick` (83–119).
- **Observability/settlement:** `engine/observe.ts` wildlife block (629–656) and observation shape (1203–1217); `engine/observe-alerts.ts:3931–3969`; `engine/observe-views.ts:5041–5045`; `engine/community.ts` crop-damage complaint registration/Night path (1334–1360, 1541–1574); `engine/scoring.ts#computeNav`/`#defaultPricers` (303–310, 1032); `engine/state/field-state.ts#WildlifeFieldState` (341–360); `engine/state/invariants-extra.ts:566–595`.
- **Schemas/aliases:** `tools/registry/schema-extras.ts`, `tools/input-schema-fallbacks.ts` (wildlife keys, common keys, boolean args), `tools/registry-types.ts#TOOL_ARG_ALIASES`/`normalizeToolArgKeys`.
- **Caller search:** grep for `wildlifeFieldFactor`, `economicThresholdPressure`, `economicThresholdForSpecies`, `fieldDamageFactor`, `wildlifeCropDamageComplaint`, `wildlifeCropDamageNightSignals`, `scoutingOwnerHours` — each named helper has at least one live caller; `record_wildlife_observation` is an engine helper with no separate tool registration (not an advertised dead tool).

## What was not checked / not proven

- No test command, no full check chain, no CI, no provider/model API, no dispatcher invocation.
- The seeded `uniform` draw for seed `'farmbench'` at any day was not evaluated; all per-day pressure magnitudes in the reports are **formulas**, not outcomes.
- No paired treated-vs-untreated field, no second-season 365-day run, no terminal NAV measurement, no runtime confirmation that a dispatch reaches a handler and commits state.
- Grade/lot value effects were traced as a code path only (`fieldPestQuality` → `pestQuality` telemetry → `dailyQuality`/`cumulativeQuality` → `biologicalYield`/harvest lot), not measured.

## Consistency checks performed

- Profile constants and caps match the prompt's stated figures: 0.035/animal-day, peak 60, spread 110, days 0–90; 0.18 cap; 100,000¢/ac; 4 controls / 12 observations / 30-day age.
- No duplicate wildlife tool registration, no placeholder/shadow entry, all emitted wildlife result codes are registered, and dispatcher result-code validation (`dispatcher.ts:1575–1584`) will not misclassify them as `HARNESS_ERROR`.
- Ledger postings are balanced (`crop_protection` debit / `cash` credit) and cash is recomputed from the ledger; rejection paths return the original state before any posting.
- Invariants bound wildlife records each tick, including the year boundary (`runTick` → `assertStateInvariants`).

## Verdict summary

- **Overall: Partially functional.** Technical support source-verified with four open caveats (RAB-01..RAB-04); economic viability and second-season repeatability **not verifiable** (RAB-08); three low-severity schema/cost drift items (RAB-05..RAB-07).
- No Critical finding: no core-loop blocker, state corruption, harness crash or money mint was identified in current source.
