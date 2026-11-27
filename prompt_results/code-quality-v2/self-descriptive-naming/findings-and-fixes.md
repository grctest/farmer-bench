# Findings and fixes — self-descriptive naming (v2)

Severity-ranked, source-verified findings from a read-only naming audit of FarmBench. Every symbol was opened in the current tree and its callers traced across `src/`, `tests/`, `lat.md/`, and `src/farmbench/api-manifest.json`. **All fixes below are text-only proposals — no repository file was changed.** Line numbers are from the current tree and deliberately differ from the earlier audit where files have drifted. Validation was blocked by mount I/O faults; see [validation-evidence.md](validation-evidence.md).

## Summary table

| ID | Severity | Finding | Status | Step |
|---|---|---|---|---|
| N-01 | **High** | `ImageryValues.vigour/moisture/nitrogen` are `0..1` indices with unit-free names that feed physics multipliers. | Open (prior F-02 unfixed) | 1, 2, 5 |
| N-02 | **High** | `DomainCapability.enabled`/`present` are subject-less flags; full rename conflicts with untouchable `agent-*` probes. | Open (prior F-03 unfixed) | 1, 3, 5 |
| N-03 | Medium | `AutomationRuleState.enabled` lacks a predicate subject; tool arg and persisted key must stay fixed. | Open (prior F-05 unfixed) | 3, 5 |
| N-04 | Medium | `preflightModels(..., enabled)` reads `if (!enabled)` without naming the gated subsystem. | Open (prior F-06 unfixed) | 3 |
| N-05 | Medium | Wood lactation exponents `b`/`c` are opaque in a documented `a·t^b·e^(-c·t)` formula. | Open (prior F-07 unfixed) | 1, 2 |
| N-06 | Medium | `handleParasiteActions` names the mechanism, not its nullable effect; a `lat.md` wiki link names it. | Open (prior F-08 unfixed) | 4, 5 |
| N-07 | Medium | Dispatcher `envelope()` is a noun-as-factory and `ToolEnvelope` locals are named `result`. | **New** | 1, 4 |
| N-08 | Medium | Regression locals `n`/`num`/`den` in `livestock-depth.ts` disagree with spelled-out siblings. | **New** | 1, 2 |
| N-09 | Low | `marketReport.enabled` is constant `true`; three optional `enabled` seams are presence markers. | Open (prior F-09 unfixed) | 3, 5 |
| N-10 | Low | `done` is a `Set` in one module and a `0..1` fraction in another; `temp` is a directory path. | **New** | 1, 2 |
| N-11 | Low | `found` locals hold found entities, not booleans. | **New** | 1 |
| N-12 | Low | `force`/`strict` flags are not predicate-named; `let changed = false` is a 14-site pattern. | **New** | 3 |
| N-13 | Low | Latency/score `result` locals are acceptable and intentionally left alone (no-op finding). | Info | 1 |
| N-14 | Info | Prior F-01, F-04, F-10 and all section-4 anchors are verified fixed/effect-named. | Verified | 2, 4 |

---

## IN-SCOPE FINDINGS

### N-01 — High — imagery indices named as measured quantities

- **File/symbol:** `src/farmbench/engine/imagery.ts:54-58` `ImageryValues`; truth literal `:165-169`; noisy literal `:173-184`; advice reads `:245,247`.
- **Evidence:** `vigour: clamp(cumulativeQuality)`, `moisture: clamp(soil.waterMm / 100)`, `nitrogen: clamp(soil.nitrateNitrogenKgHa / 100)`, all constrained to `[0,1]` by `Math.max(0, Math.min(1, …))` and `clamp` (`:171-172`). Consumed as multipliers `1.1 - order.values.nitrogen * 0.4` and `1.2 - order.values.moisture * 0.5` (`:245,247`), i.e. they change irrigation prescriptions. Elsewhere the codebase distinguishes `soil.waterMm` from `relativeHumidityPct`, so bare `moisture` invites a wrong-unit reading.
- **Before → after (text only):**
  ```
  interface ImageryValues { readonly vigour: number; readonly moisture: number; readonly nitrogen: number; }
  → interface ImageryValues { readonly vigourIndex: number; readonly moistureIndex: number; readonly nitrogenIndex: number; }
  ```
  Update the two literals and the two advice reads to match. Do **not** append `Pct`: these are `0..1` fractions, not percent.
- **Compatibility:** keep persisted JSON keys `vigour`/`moisture`/`nitrogen` unchanged via an explicit boundary mapping; `Observation` is provider-facing, so a serialized-key change needs a version decision.

### N-02 — High — `DomainCapability` flags lack subjects

- **File/symbol:** `src/farmbench/engine/active-domains.ts:40-46` `DomainCapability`; local `has` at `:52`; seven literals `:54-106`; invariant `:112`; reader `src/farmbench/engine/observe-alerts.ts:856-857`; test `tests/unit/engine/crop-animal-expansion.test.ts:644`.
- **Evidence:**
  ```ts
  readonly enabled: boolean;
  readonly present: boolean;
  ...
  const has = (domain: string): boolean => activeDomains(state).includes(domain);
  ...
  if (capability.enabled && !capability.present) { ... }
  ```
  `enabled && !present` means "active domain whose proving state is missing"; an external probe literally measures `c.enabled === c.present` (`agent-extra-readiness/.../probes/probe.ts:25`), proving the two are easy to conflate.
- **Before → after (text only):** `enabled` → `isActive`, `present` → `hasStateEvidence`, local `has` → `isDomainActive`; condition becomes `if (capability.isActive && !capability.hasStateEvidence)`.
- **Compatibility/blocker:** `agent-extra-readiness/interaction/domain-activation-tick-set-farmer/probes/probe.ts:25` and `probe-midseason.ts:43,55` read `c.enabled`/`c.present` and are untouchable `agent-*` outputs (scope guardrail §5). Keep deprecated readonly aliases until authorization to edit those probes exists. `lat.md/state-model#Active domains` links `domainCapabilityMap` (name unchanged), so no doc edit needed.

### N-03 — Medium — `AutomationRuleState.enabled` lacks a predicate subject

- **File/symbol:** `src/farmbench/engine/state/advanced-systems-state.ts:371`; readers `src/farmbench/engine/automation.ts:143` and `src/farmbench/engine/state/invariants-advanced-systems.ts:188`; writer `src/farmbench/tools/registry/operations.ts:359`.
- **Evidence:** `if (!rule.enabled) continue;` and `if (typeof rule.enabled !== 'boolean')` do not say what is enabled; `operations.ts:307` also reads the agent arg `input['enabled'] === false`.
- **Before → after (text only):** state field `enabled` → `isEnabled` at the four sites above; `if (!rule.isEnabled) continue;` reads as a sentence.
- **Compatibility:** keep `input['enabled']` (`operations.ts:307`) and the persisted `automation.rules[].enabled` key unchanged via a boundary mapping; reword prose in `lat.md/scheduler.md` while leaving wiki links intact.

### N-04 — Medium — `preflightModels(..., enabled)` hides what is disabled

- **File/symbol:** `src/farmbench/season/orchestration.ts:491-499` `preflightModels`; single call `:236`.
- **Evidence:** `async function preflightModels(attempts, resolveAdapter, enabled: boolean, timeoutMs, signal) { if (!enabled) return {}; }`; the doc (`:486-490`) explains the flag gates credential/listing/tool-capability preflight.
- **Before → after (text only):** parameter `enabled` → `shouldPreflight` at declaration and call; `if (!shouldPreflight) return {};`. Private function, no export/manifest change.

### N-05 — Medium — Wood lactation exponents `b` and `c`

- **File/symbol:** `src/farmbench/engine/calibrated-livestock.ts:149-150`, uses `:153-155`.
- **Evidence:** comment documents `Y(t) = a·t^b·e^(-c·t)` with peak days 50–60; `const b = 0.2; const c = 0.0035;`, then `peakDay = b / c`, `shapeAtPeak = peakDay ** b * Math.exp(-c * peakDay)`, `shape = dayInMilk ** b * Math.exp(-c * dayInMilk)`.
- **Before → after (text only):** `b` → `woodShapeB`, `c` → `woodDecayC` at declaration and uses; extend the existing comment with "Sync: changing either re-targets the calibrated peak (days 50–60)." Local consts only.

### N-06 — Medium — `handleParasiteActions` names mechanism, not effect

- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts:26`; callers `registry-livestock-husbandry.ts:63,83`; wiki link `lat.md/tool-plumbing.md:11`; `@lat:` backlink at `registry-livestock-parasites.ts` file head.
- **Evidence:** doc comment says "Returns null when the action is not a parasite action"; return type `ToolInvocationResult | null`. The nullable "not my action" branch is the surprising behavior a name should surface.
- **Before → after (text only):** `handleParasiteActions` → `tryApplyParasiteAction` at declaration, import, call, and the `lat.md/wiki` link; keep `// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]` immediately above the renamed function.

### N-07 — Medium — dispatcher factory named by noun; envelopes named `result` (new)

- **File/symbol:** `src/farmbench/runner/dispatcher.ts:584` `envelope`; call sites `:638,709,896,1182,1283,1342,1525`; `result` params/locals holding `ToolEnvelope` at `:197,706,896,1525`.
- **Evidence:**
  ```ts
  function envelope<TData>(session, ok, code, data): ToolEnvelope<TData> { ... }
  ```
  Sibling factories in the same module are `rejectedToolEnvelope` (`:629`) and `envelopeAfterBudgetClosure` (`:704`). The `withCurrentRoundMetadata(result: ToolEnvelope, …)` parameter at `:197` is typed but not named as an envelope.
- **Before → after (text only):** `envelope` → `buildToolEnvelope` at all eight sites; `result` → `toolEnvelope` at the four envelope-typed sites. Private function, no API-manifest impact. Do **not** rename the exported guards `isSuccessfulEnvelope`/`isFailedEnvelope` (`:341,348`; manifest `:582,593`) — they are already predicate-named and manifest-sensitive.

### N-08 — Medium — regression slope locals disagree across sibling modules (new)

- **File/symbol:** `src/farmbench/engine/livestock-depth.ts:45,50,51,54,60` and `src/farmbench/engine/livestock-reserves.ts:741`.
- **Evidence:** both compute `conditionSlopePerEntry`; `livestock-depth.ts` uses `n`, `num`, `den` while `livestock-reserves.ts` uses `n`, `numerator`, `denominator` for the same quantities.
- **Before → after (text only):** in both modules use `entryCount`, `covarianceNumerator`, `varianceDenominator` (and `entries: entryCount` in the returned record). Private locals only.

### N-09 — Low — constant and presence-only `enabled` seams

- **File/symbol:** `src/farmbench/engine/observe.ts:894-897` `marketReport.enabled`, emitted `:1308-1312`; `src/farmbench/engine/state/types.ts:303-304,410` `transactionFriction.enabled`, `autoResume.enabled`, `pausedOrderCarryover.enabled`; readers `src/farmbench/engine/scheduler/index.ts:905,1298`.
- **Evidence:** `marketReport: { enabled: true, ... }` is emitted whenever `marketRhythm !== undefined`, so the flag cannot be `false`. Only `pausedOrderCarryover?.enabled` has real readers (`=== false` / `!== false`); the other two seams have no writer in `src/`.
- **Before → after (text only):** `marketReport.enabled` → `isActive` with a "presence is the signal" comment; `pausedOrderCarryover.enabled` → `isEnabled` at both scheduler reads; for `transactionFriction`/`autoResume`, either rename in the same persisted-shape migration or document them as presence-only.
- **Compatibility:** `Observation` is provider-facing; serialized-key changes need a deliberate version decision.

### N-10 — Low — `done`/`temp` locals hide type or scale (new)

- **File/symbol/evidence:** `src/farmbench/engine/emergency-response.ts:213` `const done = new Set(...)` (a set of completed action ids); `src/farmbench/engine/scheduler/work-orders.ts:875` `const done = (zoneProgress[zone.id] ?? 0) / 100` (a `0..1` fraction); `src/farmbench/validity/performance.ts:342` `const temp = await mkdtemp(...)` (a directory path).
- **Before → after (text only):** `done` → `completedActionIds`, `done` → `zoneCompletionFraction`, `temp` → `temporaryDirPath`.

### N-11 — Low — `found` holds an entity, not a boolean (new)

- **File/symbol/evidence:** `src/farmbench/engine/letters.ts:269,290,338` `const found = findLetter(...)` followed by `found.letter.*`; `src/farmbench/tools/registry/housing.ts:229,380,525` `const found = findHerd(...)`.
- **Before → after (text only):** `found` → `letter` / `herd` (or `foundLetter` / `foundHerd`) at declaration and uses, so `if (found === undefined)` no longer suggests a boolean.

### N-12 — Low — flag locals without predicate subjects (new)

- **File/symbol/evidence:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:412` `const force = input['force'] === true;`; `src/farmbench/runner/personas.ts:523` `const strict = objective.higherIsBetter ? …`; `let changed = false;` occurs 14 times under `src/farmbench/` (e.g. `engine/machinery-system.ts:493,1078`, `engine/storage-logistics.ts:289`, `runner/replay-cursor.ts:342`).
- **Before → after (text only):** `force` → `shouldForce`, `strict` → `isStrict`, `changed` → `hasChanges`. Keep the agent arg `force` unchanged; batch the `changed` pattern with a full call-site sweep.

### N-13 / N-14 — Info — no action required

- `const result = checkVaccineFridge(...)`, `result = testForageLot(...)`, `result = await runProviderDay(...)` (`engine/herd-work.ts:449`, `engine/commands.ts:127`, `season/attempt.ts:484`) are immediately-typed call results; renaming them adds noise.
- **Verified fixed prior findings:** `scoring.ts:280-309` now uses `nitrogenSufficiencyRatio`/`phosphorusSufficiencyRatio`/`potassiumSufficiencyRatio`/`soilQualityFactor` (old `n`/`p`/`k`/`factor` gone); `validity/exploits.ts:330-346` now uses `buildExploitResult(..., carriesRisk, ...)` with an enriched Purpose/Owner/Sync comment; `calibrated-finance.ts:455` `denialTriggers`, `livestock-depth.ts:270` `windTerm`, `weather.ts:214` `mixedWord`, `performance.ts:285` `percentileValues`.
- **Section-4 anchors verified effect-named:** `scoring.ts:718` `scoreFarmRun`, `state/invariants.ts:89` `assertStateInvariants`, `observe.ts:1179` `buildObservation`, `facade.ts:318` `navSnapshot`, `dispatcher.ts:341,348` `isSuccessfulEnvelope`/`isFailedEnvelope`, `core/money.ts:14` `Money`, `core/units.ts:13` `CANONICAL_UNITS` with unit-bearing conversions.

---

## OUT-OF-SCOPE BLOCKERS

### B-01 — Environment I/O faults block validation

`bun run check`, `types`, `lint`, `reference:check`, `api:check`, `bun test`, and CLI probes failed with `EIO reading ...`, `Input/output error`, `CouldntReadCurrentDirectory`, or `Script not found` (script files were confirmed present). These are mount failures, not code failures. No check was made to pass by changing repo state. Full output: [validation-evidence.md](validation-evidence.md).

### B-02 — Untouchable `agent-*` probes freeze `DomainCapability`

`agent-extra-readiness/interaction/domain-activation-tick-set-farmer/probes/probe.ts:25` and `probe-midseason.ts:43,55` read `c.enabled`/`c.present`. Scope guardrail §5 forbids editing `agent-*` outputs, so N-02 cannot be fully completed without either compatibility aliases or explicit operator authorization.

### B-03 — `lat` tooling non-functional

`lat check` returned only `Check failed`; `lat_locate`/`lat_search` returned no sections/results; no `lat` CLI binary is on PATH. Wiki-link integrity for N-06 could only be checked by direct file read.

### B-04 — Persisted / public-key policy decisions

N-01, N-03, N-09 change fields on persisted/provider-facing shapes; N-02/N-03 touch exported types. Public API renames require synchronized `api-manifest.json` and `lat.md/` updates; key renames require an authorized state migration. These are deliberate decisions, not mechanical renames, and are therefore documented rather than proposed as immediate edits.

### B-05 — Git ownership (minor)

`git status` failed with `detected dubious ownership`; git config was not modified per instructions, so no git-based diff verification was performed.

## Recommended implementation order

1. **N-07, N-08, N-10, N-11, N-12** — local/private renames with no API or persistence impact; safe to batch.
2. **N-04, N-05** — private locals/params; low risk.
3. **N-06** — cross-boundary source + `lat.md` wiki link; keep `@lat:` backlink attached.
4. **N-01, N-03, N-09** — persisted/provider-facing keys; decide compatibility mapping and versioning first.
5. **N-02** — resolve the `agent-*` probe conflict before touching `DomainCapability`.
6. After each batch, re-run [step-6](step-6-validation.md) and confirm the baseline hashes are unchanged.
