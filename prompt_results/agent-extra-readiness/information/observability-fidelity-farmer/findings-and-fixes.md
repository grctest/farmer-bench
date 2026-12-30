# Findings and fixes — observability-fidelity farmer

Severity-ranked findings for the narrow fidelity lens (fidelity must be view-only,
observable and correct). Each finding cites a checked-in probe output or a
source file/symbol with its live caller chain.

Evidence classes: `runtime-probed (seed 1)` and `source-verified`.

---

## HIGH — H1. Noisy read-tool projection treats absolute-error metrics as percentages, producing impossible values and cross-tool contradictions

**Evidence (runtime-probed, seed 1 + synthetic range probe):**
`probes/probe-06-noise-magnitudes.seed1.out`,
`probes/probe-02-tool-payloads.seed1.out`.

- `healthPct` is declared with a ±3 **point** band in
  `transformHerds`, but `applyAgentObservability` calls
  `scaled(value, ..., 3)`, meaning `value × (1 ± 3)`.
  Over 2,000 seeds a `healthPct: 100` read ranged from **−199.74 to 399.74**.
- `soilTemperatureC` is declared as ±1 **°C** in `transformFields`, but the
  read projection multiplies it by `1 ± 1`: a 20 °C reading ranged from
  **0.02 to 39.98 °C**.
- On the real seed-1 farm the same field/herd reports different noisy values
  through different tools in the same session:
  `get_observation` field soil water **134.44** vs `get_field_status`
  **147.75**; `get_observation` herd health **97.9** vs `get_herd_status`
  **98.82**.
- Neither path clamps `healthPct` to `0..100`.

**Root cause (source-verified):**
- `src/farmbench/runner/observability.ts#transformFields` and
  `transformHerds` use additive deltas (`noise(..., 3)`, `noise(..., 1)`).
- `src/farmbench/runner/observability.ts#applyAgentObservability` shares the
  same `NOISY_NUMERIC_KEYS` table (line 409) but uses
  `scaled()` inside `projectValue`, interpreting each magnitude as a relative
  multiplier. `scaled` is `value * (1 + noise)`.
- The draw keys also differ: `applyObservability` keys by
  `${level}:${yearIndex}:${runDay}:${seed}:water:${field.id}`, while
  `applyAgentObservability` (legacy `keyMode`, the only live mode) collapses
  to the leaf key, so the same field/herd gets a different factor in each
  surface.

**Fix:**
- Replace the `NOISY_NUMERIC_KEYS` reuse in `applyAgentObservability` with
  metric-aware transforms: additive offsets for `healthPct` (±3 points) and
  `soilTemperatureC` (±1 °C), relative factors for water/GDD/feed, with a
  `0..100` clamp on `healthPct`.
- Key both projections from the same helper (`observationKey` + entity id +
  metric) so `get_observation`, `get_field_status`, `get_herd_status` and any
  other read surface publish one consistent noisy value.
- Add a parity test asserting `get_observation` and single-record reads return
  the same projected values at every level.

---

## HIGH — H2. `missing` omits fields/herds but leaves dependent views and alerts that still name them

**Evidence (runtime-probed):**
`probes/probe-05-alerts-and-dependent-views.seed1.out`.

- With deterministic seed `probe-seed-3` (chosen because its 20% draw omits
  both `F-001` and `H-001`), the projected view reports
  `fieldsShown: []` and `herdsShown: []`, yet:
  - `F-001` is still present in `diversified`, `weather`, `alerts`,
    `settlementBasis`;
  - `H-001` is still present in `welfareCertification`,
    `poultryNextActions`, `speciesChoreView`, `v6`, `alerts`,
    `settlementBasis`;
  - alert `reserve:feed:H-001` is still published even though herd `H-001`
    was omitted.
- On the default seed 1, `missing` already drops 6 of 18 alerts, including
  `reserve:feed:H-001`; the omission is drawn per alert id, so an alert about
  an omitted object can survive while a different alert is dropped.

**Root cause (source-verified):**
- `src/farmbench/runner/observability.ts#applyObservability` missing branch
  filters only `fields`, `herds`, `workOrders`, `notices`, `alerts`,
  `deadlines`, `readiness.herdCare`, `advisoryProjection` and `parlourCrew`.
  Everything else is inherited untouched from `...observation`.
- `withoutRecord` filters alerts by the alert record's own id, not by the
  field/herd ids embedded in the alert id or `data`.

**Fix:**
- Apply the existing `keptFieldIds` / `keptHerdIds` filters to every
  dependent view that can mention them (`weather`, `diversified`,
  `welfareCertification`, `poultryNextActions`, `speciesChoreView`, `v6`,
  `settlementBasis`) or rebuild those slices from the kept records.
- Filter alerts that reference omitted ids (e.g. extract `F-###`/`H-###` from
  `alert.id`/`alert.data` and drop when omitted).
- Add a regression test using a forced-omission seed asserting no dangling
  field/herd ids remain anywhere in the serialized view and that no alert
  references an omitted object.

---

## HIGH — H3. Fidelity edits every read-tool payload, not only the prompt view; the prompt-view-only guarantee is violated at the tool boundary

**Evidence (runtime-probed, seed 1):**
`probes/probe-02-tool-payloads.seed1.out`,
`probes/probe-03-round-trip.seed1.out`.

- All nine read tools probed (`get_observation`, `get_fields`,
  `get_field_status`, `get_herd_status`, `get_finance`, `get_inventory`,
  `get_market_prices`, `get_work_orders`, `get_nav_breakdown`) return
  payloads that differ from `full` at every non-full level, even when the
  underlying values are unchanged (`get_finance`, `get_nav_breakdown`).
- Every non-full read payload carries an `observability` object with `level`,
  `reportKey` and notes. The fidelity level is therefore embedded in the
  agent-facing tool payload.
- In contrast, write-tool payloads (`order_input`, `end_phase`, `end_day`)
  do not carry the block and have identical data hashes across all levels
  (`probes/probe-03-round-trip.seed1.out`).

**Root cause (source-verified):**
- `src/farmbench/runner/dispatcher.ts#invokeTool` calls
  `runner/dispatcher-transcript.ts#observationWithSessionContext` for every
  call. That function applies `applyAgentObservability` to every read-only
  tool except `get_observation`, and `applyObservability` to `get_observation`
  (lines 345 and 364).
- `lat.md/providers.md#Fidelity and perturbation` documents this read
  projection, so it is intentional in the current design — but it contradicts
  the prompt's stated guarantee that fidelity edits *only the prompt view*.
  The canonical-state half of the guarantee still holds (state hashes are
  identical).

**Fix (choose one contract explicitly):**
- **Prompt-view-only:** move fidelity out of `invokeTool` /
  `observationWithSessionContext`; return canonical read payloads from tools
  and apply fidelity only in `buildDayPrompt` (or gate the read projection
  behind a dedicated operator flag).
- **Fidelity-scoped tool surface:** keep the projection, document it as part
  of the contract, remove the `observability` metadata from the payload (or
  make it opt-in), and fix H1/H2 so cross-tool results agree.
- Whichever contract is chosen, add a test pinning either read-payload parity
  or the documented projection.

---

## MEDIUM — M1. The observability neutrality check is self-attested and cannot fail

**Evidence (source-verified):**
- `src/farmbench/validity/exploits.ts#observabilityNeutralityCheck` (line
  1087) computes its result solely from `input.hiddenStateVisible` and
  `input.stateChangedByObservation` booleans.
- `runAdvancedSystemsExploitChecks` (line 1106) defaults both to `false`
  (lines ~1135–1138).
- `scripts/validity-gates.ts#runSelfCheck` calls
  `runAdvancedSystemsExploitChecks()` with no observability input (line 379),
  and `collectDominanceEvidence` likewise supplies only `option`.
- Therefore `observability-state-neutrality` always passes regardless of
  whether `applyObservability` mutates state or leaks hidden truth.

**Fix:**
- Replace the boolean input with an executed probe: build a seed state,
  capture `stateHash`, apply every fidelity level and call representative
  read tools, then assert the hash is unchanged and compare projected vs raw
  values to derive `hiddenStateVisible`. Use this in `runSelfCheck` and keep
  the existing check id.

---

## MEDIUM — M2. Observability does not survive state persistence/reload, and `missing` cannot be represented in `runConfig`

**Evidence (runtime-probed, seed 1):**
`probes/probe-07-fidelity-persistence.seed1.out`.

- `applyRunProvenanceToState` with `observabilityLevel: 'noisy'` leaves
  `state.runConfig.observability` at `full`; the live provenance reads
  `noisy`, but after `JSON.parse(JSON.stringify(state))` it reads `full`, and
  a session created from the reloaded state has `observability: 'full'`.
- `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState` stores
  the label in a non-enumerable, hash-exempt seam
  (`__farmbenchRunProvenance`); `canonicalStringify` and persistence do not
  serialize it.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` explicitly
  tolerates a missing seam, masking the lost label.
- `src/farmbench/engine/state/invariants-advanced-systems.ts` only allows
  `full|noisy|delayed` in `runConfig.observability`, while
  `runner/observability.ts#OBSERVABILITY_LEVELS` publishes four levels and
  `runProviderDay` accepts all four.
- `runner/scenario-library.ts#runScenario` maps a `missing` run-config label
  back to `full`.

**Fix:**
- Persist the fidelity level in a serialized field (or have every resume path
  rebuild `session.observability` from the attempt manifest/identity).
- Add `missing` to the persisted `RunConfigState` invariant if it is a valid
  state-level level; otherwise document it as session-only and ensure the
  manifest/resume path round-trips it.
- Add a persistence round-trip test for all four levels.

---

## MEDIUM — M3. Published `observabilityReportKey` has no consumer, and two projection options have no live caller

**Evidence (source-verified):**
- `rg observabilityReportKey src/farmbench` returns only
  `runner/observability.ts` (definition and internal uses at lines 229, 473,
  637) plus tests. No result record, manifest, leaderboard or scoreboard reads
  `reportKey`.
- Results actually group by the plain `observability` label via
  `runner/results.ts#resultProvenanceIdentityKey` and
  `runner/rankability.ts#rankabilityConfigurationKey`.
- `applyAgentObservability` exposes `keyMode: 'unified'` and
  `noisyScalars` options, but no live caller passes either (the dispatcher
  uses the defaults).
- `lat.md/providers.md#Fidelity and perturbation` says `reportKey` lets
  results group by fidelity.

**Fix:**
- Either store/consume `reportKey` in result provenance or stop publishing it
  to the agent; update the `providers.md` sentence to say results group by
  `provenance.observability`.
- Remove the unused `keyMode`/`noisyScalars` options or document that they are
  test-only.

---

## MEDIUM — M4. The published per-level fidelity knobs (`noisePct`, `delayHours`, `missingRecordPct`, `ambiguousAlertPct`) are never read by the observation transform

**Evidence (source-verified):**
- `src/farmbench/engine/run-config.ts#resolveRunConfig` reads
  `observability_levels` from `catalog/data/run-modes/modes.json` and writes
  `noisePct` (8/5/0), `delayHours` (0/24/0), `missingRecordPct` (5/10/0) and
  `ambiguousAlertPct` (50/25/0) into `state.runConfig`.
- Those four fields are only validated by
  `invariants-advanced-systems.ts`; no observation code reads them.
- `runner/observability.ts` hardcodes the same magnitudes (8% water, 3% GDD,
  1 °C, 3 points health, 5% feed, 20% missing, 50% ambiguous), so a catalog
  edit or a different `noisePct` can never change the view.
- `missing` is not present in the catalog's three-level
  `observability_levels` list at all.

**Fix:**
- Either feed the catalog values into `applyObservability` (with a clear
  source of truth for each metric's unit) or remove the unused config fields
  and document the hardcoded constants. In either case, align the level list
  with `OBSERVABILITY_LEVELS` and add a test proving a config change alters
  the transform.

---

## LOW — L1. `applyObservability` noisy can produce `healthPct` outside 0..100

`transformHerds` adds ±3 with no clamp; a herd at 98 can read 101. Clamp to
0..100 (same as the fix for H1).

## LOW — L2. Documentation mixes two fidelity taxonomies

`lat.md/invariants.md` says observability is `full|noisy|delayed`, while
`lat.md/providers.md#Fidelity and perturbation` calls the four-level set
authoritative for the observation transform and provider session. Point both
sections at the split and state which layer owns which set.

## Notes (not defects)

- `createSession` calls `enableMarketRhythm` and therefore changes the state
  hash from the pre-session baseline (`779448e9…` → `05f4e207…`) identically
  at all four fidelity levels. This is a session-boot state change, not
  fidelity-derived; it is recorded so baseline comparisons use the right hash.
- `buildDayPrompt` records `window.unobservableCriticalAlerts` (id, severity,
  enabling tool, deadline) for hidden critical alerts. It is in the prompt
  window evidence, not in the agent-visible prompt string, and is explicitly
  marked `presentInPrompt: false`; no agent leak observed.
