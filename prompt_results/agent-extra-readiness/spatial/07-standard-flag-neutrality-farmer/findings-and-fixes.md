# Findings and fixes — standard-flag neutrality

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). All probes ran against the `/tmp/opencode/probe-spatial-07-mirror` snapshot described there; lens-critical source symbols were cross-checked in the live tree.

---

## F1 — Critical: explicit standard flags write provenance into scored state and split the hash

**File/symbol:** `src/farmbench/engine/facade.ts#createRun:92-141` (line 92 `explicitConfig`, line 105 `resolveRunConfig(...)`, line 140 `applyRunConfigToState`) and `:144-153` (explicit-only `competitors` seeding); `src/farmbench/engine/run-config.ts#applyRunConfigToState:295-357` (line 356 `runConfig: config`); `src/farmbench/engine/facade.ts#stateHash:326-330`.

**Live-caller chain:** `src/farmbench/cli/commands/run.ts#runRunCommand:174-227` (parse at 177-183, forward at 199-226) → `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:50-59` → `createRun` → `resolveRunConfig` (`run-config.ts:200-261`) → `applyRunConfigToState` → `stateHash`; the session systems are then built by `src/farmbench/runner/dispatcher.ts#createSession:360-415` and ticked by `src/farmbench/engine/facade.ts#endPhase:232-289`.

**`--seed 1` probe:** implicit `finalHash 718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3` vs explicit `1d73c3fa0f60d33b47bcb25e503415a24a4bd3276b0fed27987977829c29fd5b`, both `navCents 21175513`, both 1460 steps. Opening attribution: implicit `a103cd89…`; explicit `b1305710…`; explicit minus `runConfig` *and* `competitors` = `a103cd89…`; implicit plus resolved `runConfig` = explicit minus competitors = `5d256165…`. Both writes are independently sufficient.

**Impact:** `lat.md/architecture.md#Rulesets and comparability` ("legacy-identical hashes") and `lat.md/design-decisions.md#Realism behind data presence` ("standard hashes stay legacy-identical") are false on every flagged path. Standard runs with identical physics cannot share a leaderboard, and the exact strategy this persona relies on — proving flag neutrality — fails.

**Fix:** (1) remove `runConfig: config` from the returned state in `applyRunConfigToState` (run-config.ts:350-357) and carry the config on `FarmRun` as a new non-hashed `provenance` field (facade.ts:60-68); (2) stop seeding `state.competitors` from the `explicitConfig` branch at facade.ts:142-153 — seed it for every run that has `catalog.competitors`, or keep it out of `FarmState` entirely; (3) keep `gridTickEnabled` (`grid-tick.ts:217-222`) reading ruleset from the new provenance so physics gating survives; (4) add a golden/metamorphic assertion (F5) that opening and 1460-tick hashes are equal for implicit vs explicit standard.

---

## F2 — High: a no-op standard override (`cellM`, `livestockDetail`) changes the hash without changing physics

**File/symbol:** `src/farmbench/engine/run-config.ts#resolveSpatialConfig:109-111` (standard branch honours `override.cellM` although line 98 says "no engine system reads spatial config in PRE"), `:121-136` (`resolveLivestockDetail` records non-herd detail with "behavior same"), and `src/farmbench/engine/facade.ts#createRun:133-141` (passes `config.spatial.cellM` to `buildStartingState`).

**Live-caller chain:** `cli/commands/run.ts:179,183` → `parseSpatialCellM`/`parseLivestockDetail` → `createRun` options → `resolveRunConfig:208-212` → `createRun:133-141` → `applyRunConfigToState` → hashed `runConfig`.

**`--seed 1` probe:** `createRun({seed:'1', rulesetId:'standard', spatial:STANDARD_SPATIAL})` opening hash `b1305710…`; same with `spatial:{cellM:1,zonesEnabled:true,gridEnabled:true}` → `6268d7cd…`; same with `livestockDetail:'individual'` → `3f85b622…`. All three: NAV `26586000`, 0 `gridRef`, 0 zones, `gridTickEnabled:false`. So a flag that cannot change any simulation outcome still changes run identity.

**Impact:** hash drift is demonstrably provenance leakage, not a physics difference; it makes `--cellM 10` (the documented standard default) unsafe as an "explicit is harmless" flag.

**Fix:** in `resolveSpatialConfig`, when `ruleset === 'standard'` return `STANDARD_SPATIAL` verbatim and ignore `override.cellM`; in `resolveLivestockDetail`, return `'herd'` for `standard` regardless of override (or record the override only on the non-hashed provenance from F1). Keep the validation of *valid* override values so typos still fail closed.

---

## F3 — High: scoring and run results carry no ruleset/spatial fingerprint, so equal NAV hides hash drift

**File/symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun:596-631` / `#FarmScoreBreakdown:558-569` (no hash/config fields), `#SCORING_POLICY_HASH:546-556` (versions policy, not run config); `src/farmbench/runner/dispatcher-scripted.ts#DispatcherScriptedResult:25-32` (only `finalHash`/`navCents`).

**Live-caller chain:** `runRunCommand:188-237` → `runDispatcherNoopYears:103-114` → CLI JSON result; scoring reaches snapshots/leaderboards via `src/farmbench/engine/facade.ts#snapshot:312-324` and `src/farmbench/runner/rankability.ts#isRankable`.

**`--seed 1` probe:** `scoreFarmRun` for both arms returned the identical object `{nav: 21175513, profit: -5410487, outcome: 'completed'}` while terminal hashes were `718082a3…` and `1d73c3fa…`. `navEqual: true`, `hashEqual: false`.

**Impact:** the benchmark cannot distinguish "same run, same identity" from "different standard hash, same money" at the publication boundary — the exact blind spot flagged by `lat.md/testing-readiness.md#Stress horizons and comparability`.

**Fix:** add `stateHash`, `rulesetId` and a canonical `spatial`/`livestockDetail` fingerprint to `FarmScoreBreakdown` (scoring.ts:558-569,596-631) from `snapshot(run)`/`run.provenance`; add the same fields to `DispatcherScriptedResult` (dispatcher-scripted.ts:25-32,103-114); make `isRankable` reject same-NAV runs whose standard fingerprint differs.

---

## F4 — Medium: orientation hides the resolved config for implicit standard runs

**File/symbol:** `src/farmbench/tools/registry/foundation.ts#runConfigReport:539-548` (returns `state.runConfig ?? null`, tool declared at `:122`, dispatched at `:694`) and `src/farmbench/engine/observe.ts#buildObservation:777` (no ruleset/spatial field).

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool` → `foundation.ts:694` → `runConfigReport`; `get_observation` → `registry/observe.ts:251-272` → `buildObservation`.

**`--seed 1` probe:** `invokeTool(session,'get_run_config')` on the implicit run returned `{configId:'standard', difficulty:'standard', observabilityLevel:'full', perturbationProfile:'baseline', runConfig:null}`; the explicit run returned the full config object. `JSON.stringify(buildObservation(state)).includes('ruleset')` was `false` in both.

**Impact:** an agent cannot confirm from its own tools that an implicit run actually resolved to canonical standard; it sees `null` for the very case that must be the baseline.

**Fix:** have `runConfigReport` resolve defaults through `resolveRunConfig(catalog, {})` when `state.runConfig` is absent (the catalog is available on `FarmRun`), and add `rulesetId`/`spatial`/`livestockDetail` to `buildObservation`'s compact view.

---

## F5 — Medium: no executable check enforces flag neutrality

**File/symbol:** `src/farmbench/validity/metamorphic.ts#METAMORPHIC_RELATIONS:169-249` and `#REQUIRED_METAMORPHIC_IDS:252-266` (no `standard-flags-hash-neutral` relation); `src/farmbench/validity/gates.ts#ValidityGateId` (V1–V9 cover horizon/fairness/outcomes, not spatial-flag neutrality).

**Live-caller chain:** `runMetamorphicSuite`/`assertMetamorphicCoverage` → these lists; `evaluateValidityGates` → V1–V9 — neither calls `stateHash` on an implicit/explicit standard pair.

**`--seed 1` probe:** the drift was only observable because the audit wrote its own A/B probe; neither `bun run farmbench run --seed 1` metadata nor any validity/metamorphic suite reports it. `lat.md/testing-readiness.md#Stress horizons and comparability` is prose, not a gate.

**Impact:** the contract can regress silently; there is no red test for the critical finding.

**Fix:** add a `standard-flags-hash-neutral` relation to `METAMORPHIC_RELATIONS` and `REQUIRED_METAMORPHIC_IDS` that builds both runs with `seed:'1'`, asserts equal opening `stateHash` and equal hash after 1460 `end_phase`/`end_day` calls, and that no field gains `gridRef`/`zones`. Wire it into `runMetamorphicSuite` so `bun test` and `bun run methodology:check` fail if the relation disappears.

---

## F6 — Low: `zonesEnabled`/`gridEnabled` are advisory fields with no engine reader

**File/symbol:** `src/farmbench/engine/run-config.ts:47-58,109-116` (constructed) and `src/farmbench/engine/state/invariants-advanced-systems.ts:394-398` (shape-checked); no production reader in `src/`.

**Live-caller chain:** `resolveRunConfig:208` → stored on hashed `runConfig` → invariant validator. The real physics switch is data presence plus `gridTickEnabled` (`grid-tick.ts:217-222`, called by `applyGridTickToState:670` from `agronomy.ts:1259`).

**`--seed 1` probe:** `resolveSpatialConfig('standard',{cellM:1,zonesEnabled:true,gridEnabled:true})` forced both flags to `false`; standard runs had 0 `gridRef`/0 zones and `gridTickEnabled:false`, so forcing the flags true changed no physics.

**Impact:** the "spatial flags" in `lat.md/spatial-realism.md` are documentation-level knobs; a reader may assume they are the live gate. They are not — and they still reach the hash (F1/F2).

**Fix:** either delete the two fields from `SpatialConfig` and document realism as data-presence-only, or give them a live consumer: make `gridTickEnabled` and zone creation check `runConfig.spatial.zonesEnabled`/`gridEnabled` in addition to data presence, and add a test that a realism run with `gridEnabled:false` allocates no raster.

---

## F7 — Low: the agent has no tool to state flags, so the A/B loop is operator-only

**File/symbol:** `src/farmbench/tools/registry/foundation.ts:122` (`get_run_config` is read-only), `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` (no `ruleset`/`cellM`/`spatial` keys), `src/farmbench/tools/registry.ts#TOOL_REGISTRY`.

**Live-caller chain:** `parseCliOptions` → `cli/commands/run.ts:174-227` is the only flag-entry path; `createSession` → `invokeTool` exposes no setter.

**`--seed 1` probe:** 403 registered tools; `get_run_config` and `get_observation` present, `set_run_config` absent; fallback schema inventory has no run-config keys. The persona's two farms had to be created by separate CLI invocations.

**Impact:** acceptable by immutability design (`lat.md/catalog.md#Run configuration`), but it means "agent runs with explicit standard flags" is impossible with tools alone; only `public/engine.ts#resolveRunConfig`/`createRun` library callers can stage both arms.

**Fix:** document flags as creation-time/operator-only for this persona, and expose the resolved standard config through `get_run_config` (F4) so the agent can at least verify which arm it is in. Do not add a mutable setter — run config must remain immutable.

---

## F8 — Low: two validators for one vocabulary with unreachable CLI error path

**File/symbol:** `src/farmbench/engine/run-config.ts#parseRulesetId:68-73` (`RangeError('--ruleset must be one of standard, realism_v1.')`) vs `#resolveRunConfig:204-207` (`unknown ruleset: …`); CLI gate at `src/farmbench/cli/commands/run.ts:56-61` (`enumFlag`).

**Live-caller chain:** `enumFlag` rejects bad strings before `run.ts:177` calls `parseRulesetId`; library callers reach only `resolveRunConfig`'s check.

**`--seed 1` probe:** CLI `--ruleset bogus` → exit 2 with the `enumFlag` message; direct `parseRulesetId('bogus')` → the `RangeError`; no production path emits both.

**Impact:** harmless duplication; two error strings for the same rejection make CLI and library diagnostics diverge.

**Fix:** have `resolveRunConfig` call `parseRulesetId` on a string selection (or export one `parseRulesetSelection` used by both) so there is a single error vocabulary; keep `enumFlag` for early CLI feedback.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Explicit standard flags attach `runConfig` + competitor arena to scored state; 365-day hashes split with equal NAV |
| F2 | High | No-op standard overrides (`cellM:1`, `livestockDetail:individual`) change the opening hash with zero physics effect |
| F3 | High | Scores/results carry no ruleset/spatial fingerprint, so equal NAV hides the hash drift |
| F4 | Medium | Implicit `get_run_config` reports `runConfig: null`; observation omits ruleset entirely |
| F5 | Medium | No metamorphic relation or validity gate checks standard-flag hash neutrality |
| F6 | Low | `zonesEnabled`/`gridEnabled` are invariant-checked only; data presence plus `rulesetId` is the real gate |
| F7 | Low | No tool can state flags; A/B comparison is operator/library-only |
| F8 | Low | Two ruleset validators with different error strings; CLI makes the parser's error unreachable |
