# Findings and fixes

Severity-ranked, source-verified. **No runtime probe was run** (operator forbids tests/probes), so every finding cites a file/symbol pair with its live-caller chain rather than a `--seed 1` transcript. Counts: **1 HIGH, 2 MEDIUM, 3 LOW (6 total)**.

---

## F1 — HIGH: `get_wildlife_status` computes stale-sighting economics from the raw hidden draw

**Where:** `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` → `get_wildlife_status` invoke, lines 199–208, 226–280.

**Live-caller chain:**
`get_wildlife_status` → `observedWildlifePressureStatus` (`engine/wildlife.ts#observedWildlifePressureStatus` 586–622 → `#freshWildlifeObservation` 533–548) returns `pressure: null, stale: true` when the last sighting exceeds `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` → `freshWildlifeObservation` returns `undefined` → line 208 `decisionValues = wildlifePressure(seed, state.clock, field)` (**raw hidden vector**) → `wildlifeTreatmentDecision` (`engine/wildlife.ts#wildlifeTreatmentDecision` 343–402) → `economicThresholdForSpecies` (320–337) → `economicThresholdPressure` (`engine/pests.ts#economicThresholdPressure` 1124–1161) → published `recommendations[].{economicThreshold, netBenefitCentsPerAcre, preventableLossCents, netBenefitCents, treat}` (lines 231–249) and `controls[].{…}` (252–280).

**Why it matters:** the same response reports `observedPressure: null` and `staleObservation: true`, yet its numbers are computed from the hidden pressure the agent was never shown. Inversion: `preventableLossCentsPerAcre = netBenefitCentsPerAcre + costCentsPerAcre`; all other factors (`cropValueCentsPerAcre = 100,000`, each control's `costCentsPerAcre`/`efficacy`, each species' `damagePerAnimalDay`/exposure days) are published (`engine/observe.ts:641–654`, `engine/wildlife.ts:94–131`). For a single-target control this recovers hidden pressure up to the `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` cap and 2-decimal rounding — banded, not byte-exact, but a clear violation of "never the hidden `wildlife` draw" (prompt §4.42, `lat.md/precision-agronomy.md:77,83–85`). The status tool is the exact place the contract says to show only noisy sightings.

**Exact fix:**
1. `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` lines 204–208: replace the whole expression with `const decisionValues = observation?.values;`. Remove `wildlifePressure` from the import list (line 15).
2. Lines 226–251: when `decisionValues === undefined`, omit `recommendations` and add `recommendationsUnavailableReason: 'stale-or-no-sighting', enablingTool: 'scout_wildlife'`.
3. If per-species modeled pressure is genuinely useful, publish it explicitly with `basis:'advisory-projection'`, `settlementInput:false` (as `engine/observe-alerts.ts:3958–3968` already does for bird damage) — never as undeclared economics.
4. Do **not** change `engine/wildlife.ts#wildlifeFieldFactor`: hidden pressure must remain authoritative for settlement.

---

## F2 — MEDIUM: `fieldDamageFactor` is a 3-decimal window into hidden pressure

**Where:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` line 219 → `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` 504–530.

**Live-caller chain:**
`get_wildlife_status` line 219 `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` → `wildlifeFieldFactor` → `wildlifePressure` (515) + `economicThresholdForSpecies` (522) + `wildlifeDamageRemainingForSpecies` (524) → `1 − min(0.18, Σ pressure×damage×remaining)` rounded to millesimals. With no controls, `remaining = 1`. The *same function* is the settlement authority at `src/farmbench/engine/agronomy.ts#createAgronomySystem` line 1742.

**Why it matters:** an agent can invert the published factor into the aggregate damage sum and, in unsaturated single-species windows, recover approximate hidden pressure. Because the factor is also what reduces yield, it is an exact read on a settlement input. `lat.md/tools.md:37` requires advisory numbers to carry an advisory basis; this one has none.

**Exact fix:** in `get_wildlife_status`, replace the numeric `fieldDamageFactor` with `damageBand: 'none'|'low'|'medium'|'high'` derived from the same factor and gated on `freshWildlifeObservation` (or, if the number is retained, attach `basis: ADVISORY_PROJECTION_BASIS`, `settlementInput: false`, `enablingTool: 'install_wildlife_control'`). Keep the exact value internal to `agronomy.ts`.

---

## F3 — MEDIUM: default payback gate consumes hidden pressure when the sighting is stale

**Where:** `src/farmbench/engine/wildlife.ts#installWildlifeControl` lines 691–705; `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control` invoke lines 154–163.

**Live-caller chain:**
`install_wildlife_control` tool → passes `requireEconomicPayback: input['advisoryOnly'] !== true` (default **true**) and `seed: context?.seed` (tool lines 160–161) → `installWildlifeControl` → `observations = freshWildlifeObservation(field, clock)?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(options.seed ?? 'farmbench', clock, field))` (lines 691–695) → `wildlifeTreatmentDecision` (696–702) → `if (requireEconomicPayback && !decision.treat) return BELOW_ECONOMIC_THRESHOLD` (703–705), before any ledger write.

**Why it matters:** the agent sees no pressure evidence (`get_wildlife_status` reports null/stale) but can be refused a purchase, or allowed one, on a hidden draw. The threshold is decision-relevant (good) but not actionable from the noisy surface (bad) — exactly the "threshold/economic decision reads hidden pressure" seam the prompt asks to verify (§4.34, §4.42).

**Exact fix:** in `engine/wildlife.ts#installWildlifeControl`, delete the `wildlifePressure(...)` fallback at line 695. When `requireEconomicPayback === true` and no fresh observation exists, either (preferred) return `{ ok: false, code: 'ENABLING_TOOL_REQUIRED', data: { enablingTool: 'scout_wildlife' } }` with no cash movement (`ENABLING_TOOL_REQUIRED` is already a registered code), or apply the gate only in advisory mode with `economicPaybackAdvisoryOnly: true` and `basis: 'stale-observation'` using the last observation. Keep `economicThresholdPressure` as the economics authority.

---

## F4 — LOW: `scout_wildlife` omits owner hours and hardcodes the noise multiplier

**Where:** `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` scout invoke, lines 44–48, 123–125; authority `src/farmbench/engine/scouting.ts#scoutingOwnerHours` lines 42–49 (used by `src/farmbench/tools/registry/info-economy.ts:663`).

**Live-caller chain:** `scout_wildlife` → `scoutingCostCents(field.acres)` only (line 48); `const noiseMultiplier = 1` (46); caller-supplied `noiseMultiplier` echoed as `ignoredArgs` (123–125). No owner-hour charge on the successful recorded path.

**Why it matters:** `lat.md/precision-agronomy.md:7,13` says scouting charges a base fee plus per-acre and *consumes owner hours*; the sibling `scout_field_visit` charges both. The wildlife action is cheaper in capacity than advertised and its information fidelity is not wired to a published sensor/subscription multiplier.

**Exact fix:** import `scoutingOwnerHours` in `tools/registry/wildlife.ts`; after the cash check compute `const ownerHours = scoutingOwnerHours(field.acres)`; on the successful `(recorded.recorded)` path only, add it to `extendedSystems.wellbeing.workedHoursToday` and include `ownerHours` in `data`; update the tool description. Source `noiseMultiplier` from the same published fidelity helper `scout_field_visit` uses instead of the literal `1`. Preserve the `NO_WILDLIFE_OBSERVATION` zero-charge path.

---

## F5 — LOW: declared payback aliases not honoured or echoed

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts:112–117` (`install_wildlife_control: ['enforcePayback','enforce_payback','advisoryOnly','advisory_only']`); `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control` line 160 (reads only `input['advisoryOnly']`); `src/farmbench/tools/registry-types.ts#GENERATED_TOOL_ARG_ALIASES` 251–262 (`advisory_only → advisoryOnly` is mirrored; `enforcePayback` is not read by any handler).

**Why it matters:** an agent passing `enforcePayback: false` (a schema-advertised key) still gets the default enforced gate, with no `ignoredArgs` signal. `lat.md/tools.md:53` requires discarded values to be returned to the caller.

**Exact fix:** honour the alias in the install handler — `const advisoryOnly = input['advisoryOnly'] === true || input['enforcePayback'] === false || input['enforce_payback'] === false` — and pass that as `requireEconomicPayback: !advisoryOnly`; or add both keys to `ignoredArgs` in the result; or remove them from `toolArgFallbackKeys` if intentionally unsupported.

---

## F6 — LOW: no committed counterfactual for threshold-driven wildlife treatment

**Where / evidence:** `grep -r 'wildlife|vertebrate' src/farmbench/runner` → no matches; no `wildlife:` seam in opening state (created only by `engine/wildlife.ts#recordWildlifeObservation` 813–824). Corroborating historical lead: `prompt_results/agent-readiness-v6/vertebrate-pest-farmer/07-profit.md` and `lat.md/design-decisions.md#Evidence over claims` 57–65.

**Why it matters:** yield and cash do move (`engine/agronomy.ts:1742`, `engine/wildlife.ts:715–747`), but without a paired careful-vs-neglect reference the threshold decision's value is not published evidence. Also note the documented design tension: scouting creates the damage-activating seam, so a no-action baseline takes zero wildlife loss while the info-buyer self-activates loss (disclosed in the tool description and `activationNotice`, `tools/registry/wildlife.ts:36,223–225`).

**Exact fix:** add a seed-1 paired wildlife lens to the committed reference set that charges scouting + control cost and asserts the protected field's realized NAV/yield beats the never-scouted field. Keep the settlement path exact.

---

## Resolved since prior audit

The target folder's prior report (`findings-and-fixes.md` in this same directory, historical lead only) had four findings. Re-verification against current source:

| Prior finding | Status today | Evidence |
|---|---|---|
| F1 HIGH — status publishes economics from raw hidden draw | **Not resolved** | `tools/registry/wildlife.ts:204–208,226–280` unchanged |
| F2 MEDIUM — `fieldDamageFactor` exact oracle | **Not resolved** | `tools/registry/wildlife.ts:219` unchanged |
| F3 LOW — `scout_wildlife` no owner hours / hardcoded noise | **Not resolved** | `tools/registry/wildlife.ts:46,48,123–125` unchanged |
| F4 LOW — no committed counterfactual | **Not resolved** | no wildlife lane under `src/farmbench/runner` |

From the older, separate `agent-readiness-v6/vertebrate-pest-farmer` tree: its claim that `advisory_only` is not aliased to `advisoryOnly` **is resolved** — `registry-types.ts#GENERATED_TOOL_ARG_ALIASES` (251–262) now mirrors it — but its `enforcePayback`/`enforce_payback` declared-but-ignored finding survives as F5 above. No fix to the hidden-pressure leak has been applied in this checkout; `git status` shows no uncommitted changes to the two wildlife source files.

## Suspected seam verdict

**Confirmed.** The raw hidden draw is not returned by any tool under its own key, but `get_wildlife_status` publishes values computed from it when sightings go stale (F1) and `install_wildlife_control`'s default payback gate reads it (F3), so hidden pressure is not fully private even though it remains decision-relevant and settlement-authoritative.

## Method note

All findings are source-verified static conclusions; per the operator's constraints no `bun test`, dispatcher probe, LLM/model call, or source/config/doc modification was performed, and this audit wrote only the markdown files in this report folder.
