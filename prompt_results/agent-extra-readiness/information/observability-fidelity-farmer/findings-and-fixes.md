# Findings and fixes

Severity-ranked, **source-verified only** (no tests, no dispatcher probe, no live model provider were run, per operator constraint). Every finding cites a file/symbol pair with its live caller chain. Prior-report items are treated as historical leads; see **Resolved since prior audit** at the end.

Severity key: **HIGH** = the audit lens fails on a live path; **MEDIUM** = a documented guarantee or observable correctness is wrong/limited on a live path; **LOW** = presentation honesty or dead-code hygiene.

---

## F1 — HIGH: fidelity is projected into read-tool payloads and the level is disclosed in-band

**Where / live chain**
- `src/farmbench/runner/dispatcher.ts#invokeTool` lines 1047–1053 → `#observationWithSessionContext` (line 1048).
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` lines 63–98:
  - non-`get_observation` reads → `applyAgentObservability(data, { level: session.observability, seed: session.run.seed, currentDay, currentYearIndex, protectedKeys? })` (lines 72–80);
  - `get_observation` → `applyObservability(withTranscript, { level, seed })` (lines 91–94).
- `src/farmbench/runner/observability.ts#applyObservability` lines 185–275 and `#applyAgentObservability` lines 351–375 / `#projectValue` 397–477 add `observability: { level, reportKey?, notes }` into the returned data (lines 202–209, 231–238, 266–274, 462–475). `Observation` declares this field at `src/farmbench/engine/observe.ts` lines 3441–3445.
- `session.observability` is set in `dispatcher.ts#createSession` lines 502–505 from `options.observability ?? session.run.state.runConfig?.observability ?? 'full'`.

**Observed result:** read payloads differ by level (noisy-scaled field/herd numbers, delayed-filtered notices/events, missing-dropped records) and literally contain `observability.level`. Mutation payloads are untouched (`dispatcher-transcript.ts` lines 69–70).

**Why it matters:** the audit lens states fidelity edits only the prompt view and never tool payloads. It does edit tool payloads on a live dispatcher path. The project's own docs say otherwise (`lat.md/tools.md#Observations` line 7: "read-only results are projected through the session observability level"; `lat.md/providers.md#Fidelity and perturbation` lines 59–64). Canonical state is *not* mutated, so this is a presentation-layer leak, not a settlement leak — but under the stated lens it is the central failed guarantee.

**Fix (exact):**
1. Reconcile the contract. Option A (recommended for keeping partial observability meaningful): leave the projection but restate the lens/docs as "fidelity edits the agent's view (prompt **and** read payloads), never canonical state" — update this report's verdict accordingly. Option B (literal lens): remove the projection at `dispatcher-transcript.ts` lines 70–97 and rely only on `providers/prompt.ts#buildDayPrompt` line 540, accepting that a model can then read full state via tools.
2. If keeping projection, stop emitting the raw `level` string to the agent: remove `level` from the `observability` metadata in `observability.ts` lines 202–209/231–238/266–274/471–475, or reinterpret it as an explicitly public "view mode" label with operator sign-off.

---

## F2 — MEDIUM: `missing` silently drops critical alerts/deadlines from generic read payloads

**Where / live chain**
- `src/farmbench/runner/observability.ts#MISSING_RECORD_KEYS` lines 300–324 includes `alerts`, `deadlines`, `notices`, `events`.
- `#applyAgentObservability` lines 351–375 → `#projectValue` missing branch lines 397–418 filters ~20% of each such array (`unitDraw(...) >= 0.2`); root metadata lines 461–475 only says "Omitted records are excluded … sibling totals remain as originally reported."
- Live caller: `dispatcher-transcript.ts#observationWithSessionContext` line 72 for every read tool except `get_observation`.

**Expected behavior:** the prompt path discloses hidden critical alerts with id, severity, enabling tool and deadline (`providers/prompt.ts` lines 544–561, 937–939). Generic read payloads have no equivalent.

**Fix:** in `applyAgentObservability`, add `alerts`/`deadlines` to a protected set (extend the `protectedKeys` mechanism at `observability.ts` lines 358, 409 and pass it from `dispatcher-transcript.ts` line 72), or emit a `droppedCritical` list mirroring `prompt.ts#unobservableCriticalAlerts` in the root `observability` metadata.

---

## F3 — MEDIUM: `noisyScalars` and `keyMode` options have no live caller (dead knobs), and noise policy is inconsistent

**Where / live chain**
- `src/farmbench/runner/observability.ts#applyAgentObservability` declares `noisyScalars` and `keyMode` (lines 353–359, 371–372); `projectionLeafKey` 391–395; primitive-leaf noise gated on `noisyScalars` at lines 421–433; object-branch noise at lines 444–455 ignores it.
- Grep of `src/` and `tests/`: **no caller ever passes `noisyScalars` or `keyMode`.** The only production caller is `dispatcher-transcript.ts` lines 72–80, which passes `level`, `seed`, `currentDay`, `currentYearIndex` and (for memory tools) `protectedKeys`.

**Why it matters:** a published option that no caller can set is dead code; the primitive-leaf noise branch is unreachable in production, and changing `noisyScalars` would not change the object branch. The prompt explicitly calls out "a published helper with no caller is a defect to record."

**Fix:** either wire both options from `dispatcher-transcript.ts#observationWithSessionContext` (add `noisyScalars: true` and an explicit `keyMode` per tool policy) and honour `noisyScalars` in the object branch at lines 444–455, or delete the options and the primitive-leaf path (lines 356–357, 371–372, 384–395, 421–433) to keep one noise convention.

---

## F4 — MEDIUM: `reportKey` is a brute-forceable commitment, not a seed-hiding one-way function

**Where / live chain**
- `src/farmbench/runner/observability.ts#observabilityReportKey` lines 277–289 hashes `{ domain: 'farmbench-observability-report-v1', level, seed }` with `canonicalHash`.
- Live caller: `#applyObservability` line 194 → `providers/prompt.ts#buildDayPrompt` line 540 and `dispatcher-transcript.ts#observationWithSessionContext` line 91; published in the payload `observability.reportKey`.
- Test `tests/unit/runner/agent-surface.test.ts` lines 209–217 checks only hex shape, literal-substring absence and determinism.

**Why it matters:** the salt is a fixed public constant in source. For a low-entropy seed such as `--seed 1` (the persona's seed), an observer can enumerate candidate seeds offline and confirm the hash. `lat.md/providers.md#Fidelity and perturbation` line 63 calls it a "one-way commitment" that keeps the raw seed out of the agent's view; that holds only against literal string inspection, not enumeration. Contrast `engine/season-seed.ts#commitSeasonSeed`, which the docs describe as salted.

**Fix:** use a per-run random salt published with the key (e.g. `canonicalHash({ domain, level, salt: runId, seed })`), or drop the seed entirely and key on level + public `runId`. Remove the "keeps the raw seed out" claim, or strengthen the test to assert non-invertibility against a small candidate seed set.

---

## F5 — LOW: `delayed` keeps the current-day transcript on one path but strips it on the other

**Where / live chain**
- `observability.ts#applyObservability` delayed branch lines 213–240 clears `notices`, `activity.postings`, `activity.events` and filters alerts, but does not touch `activity.transcript` — and `dispatcher-transcript.ts` lines 83–90 injects the current-day transcript into `activity.transcript` immediately before calling it (for `get_observation` and the prompt).
- `observability.ts#CURRENT_DAY_KEYS` lines 291–298 includes `transcript` and `activity`; `#applyAgentObservability` strips them via `withoutCurrentDay` at lines 440–442.

**Fix:** in the delayed branch of `applyObservability`, set `activity: { ...observation.activity, postings: [], events: [], ...(observation.activity.transcript ? { transcript: [] } : {}) }`, or document that `get_observation` intentionally keeps today's transcript.

---

## F6 — LOW: `noisy` herd health is not clamped to 0..100

**Where / live chain**
- `observability.ts#transformHerds` lines 119–149 adds `noise(..., 3)` to `healthPct` and rounds to 0.1 without clamping (lines 129–135); the invariant hub bounds persisted `healthPct` to 0..100 (`lat.md/tools.md#Observations` / state invariants).
- Live caller: `#applyObservability` line 200 → `prompt.ts` line 540 / `dispatcher-transcript.ts` line 91.

**Fix:** `healthPct: Math.max(0, Math.min(100, Math.round((herd.healthPct + noise(...)) * 10) / 10))`.

---

## F7 — LOW: the fabricated `noisy` alert has no enabling tool

**Where / live chain**
- `observability.ts#ambiguousAlerts` lines 162–177 pushes `{ id: 'observability:ambiguous-alert', kind: 'event', message: 'Conflicting records … re-check before acting.', severity: 'medium' }` with no `enablingTool`.
- Live caller: `#applyObservability` line 201 → `prompt.ts` line 540 / `dispatcher-transcript.ts` line 91. It bypasses `noticeEnablingTool`, which normalizes all engine alerts (`engine/observe-alerts.ts` lines 4547–4661).

**Fix:** add `enablingTool: 'scout_field'` (or another registered read tool such as `get_observation`) to the fabricated alert, or route it through `noticeEnablingTool`/`resolveEnablingTool` so the hint is registry-validated.

---

## F8 — LOW: `missing` leaves sibling totals as an inference channel

**Where / live chain**
- `observability.ts#applyObservability` missing branch lines 242–275 recomputes `fieldCount`, `workOrderCount`, `workOrderIds`, `noticeCount` but leaves NAV/finance/other aggregates unchanged; the note at line 468 says "sibling totals remain as originally reported."
- `#applyAgentObservability` root metadata lines 466–470 carries the same note; live caller `dispatcher-transcript.ts` lines 72, 91.

**Fix:** recompute dependent totals from the visible subset and mark them partial, or keep the explicit note (already honest) and accept the count-inference channel as a documented limitation of `missing`.

---

## F9 — LOW: `runScenario` reports contradictory fidelity fields

**Where / live chain**
- `src/farmbench/runner/scenario-library.ts#runScenario` lines 792–806: `observabilityLevel = driver.runConfig?.observabilityLevel ?? scenario.observability ?? 'full'`; `observability = observabilityLevel === 'missing' ? 'full' : observabilityLevel`. Scenario validation allows only `full|noisy|delayed` (lines 665–668), but a driver config can supply `missing`, which `lifecycle-drivers.ts` lines 1142–1150/1186–1197 passes through to `createRun`.
- Result fields: `observability` and `observabilityLevel` disagree, and both are published in the scenario result.

**Fix:** either honour `missing` end-to-end (remove the `=== 'missing' ? 'full'` downgrade and the three-level restriction), or set `observability` to the effective level and add `observabilityDowngraded: true` when the driver requested an unsupported level. Document the mapping in `providers.md#Fidelity and perturbation`.

---

## Resolved since prior audit

The prior report in this folder was read as a historical lead only. Status against the current checkout:

- **Prior F1 ("`reportKey` is an unsalted hash of the run seed") — partially resolved.** `observability.ts#observabilityReportKey` (lines 277–289) now hashes a fixed domain salt with level and seed; the raw seed is no longer literally concatenated. The brute-force concern survives for guessable seeds and is re-rated **F4 (MEDIUM, nuance changed)**.
- **Prior F2 (noisy herd health not clamped) — NOT resolved:** re-rated **F6 (LOW)**.
- **Prior F3 (ambiguous alert names no enabling tool) — NOT resolved:** re-rated **F7 (LOW)**.
- **Prior F4 (`noisyScalars` gate inconsistency) — NOT resolved and strengthened:** no live caller sets the option, so it is dead code — re-rated **F3 (MEDIUM)**.
- **Prior F5 (`missing` sibling totals inference) — NOT resolved:** re-rated **F8 (LOW)**.
- **Prior F6 (delayed view keeps current-day transcript) — NOT resolved:** re-rated **F5 (LOW)**.
- **New this audit:** F1 (HIGH, read-tool projection — the prior report treated it as "by design", but the audit lens explicitly forbids tool-payload fidelity), F2 (MEDIUM), F9 (LOW).

## Suspected seam verdict

The suspected seam — "fidelity may leak into tool payloads or alerts, so the view-only promise is violated even though the prompt text looks correct" — is **confirmed at the presentation layer**: read-tool payloads are projected and carry `observability.level`, and `noisy` adds a phantom alert. It is **not confirmed** in canonical state or settlement: no engine consumer reads the level, projection runs after the handler commits, and mutation payloads are untouched. Every published fidelity helper named in the docs (`applyObservability`, `applyAgentObservability`, `observabilityReportKey`, `buildObservation`, `fallbackArgKeysFor`, `toolArgSchema`, `noticeEnablingTool`, `visibleProfitOpportunities`, `assertOpportunityRelevanceCoverage`) has a live caller except the two dead options in F3.
