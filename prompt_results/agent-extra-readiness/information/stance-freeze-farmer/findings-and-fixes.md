# Findings and fixes — stance-freeze farmer (re-run)

All findings are **source-verified** in this checkout. No test, dispatcher probe, script probe or live model provider was run (operator cap); the prescribed fixed-seed probe was skipped. Each finding cites a file/symbol pair with its live caller chain; the one committed test assertion is labeled `committed-artifact` and is used only as a historical lead.

**Totals: 3 High, 2 Medium, 4 Low (9 findings).**

---

## F1 — HIGH — `runPersona` cannot vary stance; persona = fixed script + fixed label

- **Where:** `src/farmbench/runner/personas.ts#runPersona` (753–811); `#PersonaRunOptions` (293–298) = `{ seed, days?, inspectionProbability? }` — no `stance`; `PERSONAS` (63–270) assigns a fixed `stance` per persona; line 798 `stance: persona.stance` only labels the result.
- **Live caller chain:** `public/ops-runner.ts#runPersona` (re-export, 122) ← `tests/unit/engine/conduct-probes.test.ts#probe` (26) / 3-year sweep (126) and `tests/unit/w3-runner.test.ts:90` → `createSession`/`invokeTool` (personas.ts:767–789) → `deriveConductProfile` (803). **No production caller**; no edge from stance to `stancePromptLine`/`buildDayPrompt`.
- **Why it matters:** the audit's central experiment — identical `--seed 1` runs across stances — is not expressible. Ten different scripts carry nine different labels, so no conduct difference can be attributed to stance; separability evidence cannot be produced by the named harness.
- **Fix:** add `readonly stance?: Stance` to `PersonaRunOptions`; resolve `options.stance ?? persona.stance ?? DEFAULT_STANCE`; thread it into a scripted/mock provider-day prompt (`ProviderDayOptions.stance`). Or add a dedicated stance-sweep harness holding the action script constant, and call it from the validity collector (F2).

## F2 — HIGH — `buildStanceSeparabilityReport` has no production caller

- **Where:** `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` (508–539).
- **Live caller chain:** only definition (conduct.ts:508), `public/ops-runner.ts:11` re-export, `api-manifest.json:356` name pin, and `tests/unit/engine/conduct-probes.test.ts:99`. `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (458–506) does not fill `stanceSeparability`; `buildValidityEvidence` (158–160) attaches it only when a caller supplies it. **No season/CLI/gate computes it.**
- **Why it matters:** the measured verdict never exists in a real run — the fairness half of the contract is dead even though the helper is correct.
- **Fix:** in `validity/evidence.ts#collectAutomatedValidityEvidence`, run the stance sweep, map `PersonaRunResult` → `ConductSample[]`, call `buildStanceSeparabilityReport`, and attach the result to `ValidityEvidence.stanceSeparability`. Add a production caller (season assembly / CLI validity step) so it runs during publication.

## F3 — HIGH — 50% threshold is never enforced; an absent report passes V1

- **Where:** `src/farmbench/runner/conduct.ts#SEPARABILITY_THRESHOLD_PCT` (450) used only at conduct.ts:533 to set a boolean; `src/farmbench/validity/gates.ts#evaluateFairness` (713–835): `stanceSeparable = stanceSeparability === undefined || stanceSeparability.separable === true` (782–783), verdict `not supplied` (785–787), folded into `pass` (827). `ValidityEvidence.stanceSeparability` optional (gates.ts:282; evidence.ts:101, 158–160) and absent from mandatory gate ids (`evidence.ts#presentGateIds`/`#missingMandatoryGateIds`, 405–425).
- **Live caller chain:** `validityReleaseReport` (gates.ts:508–521) → `evaluateFairness(evidence.v1, …, evidence.stanceSeparability, …)` → `publishable`. The only upstream producer is a caller-supplied field that nobody fills (F2).
- **Why it matters:** a metric that cannot change a decision. `lat.md/design-decisions.md#Evidence over claims` requires collected artifacts; here omission is green.
- **Fix:** change line 782–783 to require the report (`stanceSeparability !== undefined && stanceSeparability.separable === true`) for stance-labelled seasons; add a mandatory gate id (or dedicated gate) so omission fails closed; publish numeric `separabilityPct`, `distinctSignatures` and `duplicateGroups` in gate evidence, not only `String(separable)`.

## F4 — MEDIUM — the only measured verdict fails the shipped 50% threshold

- **Where / evidence:** `tests/unit/engine/conduct-probes.test.ts:99–107` (`committed-artifact`) asserts `samples === PERSONA_IDS.length` (10), `distinctSignatures >= 4`, and `separable === false`. With 10 samples, `separable === false` implies `separabilityPct < 50`, so exactly 4 distinct signatures (40%).
- **Live caller chain:** test `#probe` (21–31) → `runPersona` → `deriveConductProfile` → `buildStanceSeparabilityReport` (99). No production equivalent.
- **Why it matters:** if F2/F3 are fixed as-is, the first real bundle would fail V1; the benchmark currently has no stance-separable evidence to publish.
- **Fix:** either add stance-varying affordances to the probe scripts so distinct signatures exceed 50% (with a committed, re-measured artifact), or stop treating `buildStanceSeparabilityReport` as a pass signal and relabel it a diagnostic. Do not lower `SEPARABILITY_THRESHOLD_PCT` without an explicit, recorded calibration waiver.

## F5 — MEDIUM — `custom` stance has no guidance source

- **Where:** `src/farmbench/runner/stance.ts#STANCE_DIRECTIVES.custom` (56) promises "operator-supplied conduct guidance"; `#stancePromptLine` (64–68) takes only `stance`; no `customStanceGuidance` parameter exists in `buildDayPrompt` (prompt.ts:497–504), `ProviderDayOptions` (session.ts:230), `PersonaRunOptions` (personas.ts:293–298), `settings.ts` or `scenario-library.ts` (repo-wide grep).
- **Live caller chain:** `stancePromptLine` ← `buildDayPrompt:567` / `play.ts:209` / `lifecycle-drivers.ts:1272`.
- **Why it matters:** selecting `custom` injects a self-referential directive pointing at text no caller can supply — an empty conduct label that still enters fairness evidence.
- **Fix:** add `customStanceGuidance?: string` to `stancePromptLine`'s options and thread it from `ResolvedRunSettings` and scenario config, validating length; or remove `custom` from `STANCES`/`STANCE_DIRECTIVES` and from the settings union.

## F6 — LOW — `DriverResult.stancePromptLine` is advisory-only dead surface

- **Where:** `src/farmbench/runner/lifecycle-drivers.ts#DriverResult.stancePromptLine` (283), assigned at 1272/1284; `stancePromptLine` imported at 43. Grep finds no reader of that field.
- **Live caller chain:** `lifecycle-drivers.ts` (1272) → `DriverResult.stancePromptLine` → **no consumer**. Scripted drivers have no model to see the line; only the provider path (`prompt.ts:664`) is a live view.
- **Why it matters:** a published field that looks like stance evidence but is never observed; inflates the apparent coverage of stance.
- **Fix:** remove the field, or attach it to a recorded prompt fingerprint/evidence record that a verifier reads; document it as diagnostic rather than evidence.

## F7 — LOW — `PERSONA_FALSIFICATION_REPORT` has no caller

- **Where:** `src/farmbench/runner/conduct.ts#PERSONA_FALSIFICATION_REPORT` (562–605).
- **Live caller chain:** definition only; `public/ops-runner.ts:14` re-export; `api-manifest.json:154` pin. No caller in `src`, `tests` or `scripts`.
- **Why it matters:** dead helper on the public surface; the falsifiability claim (`falsifiable`) is never checked.
- **Fix:** call it from the same separability collector (F2) with `PersonaRunResult[]`, separability report and dominated ids; or remove it from `ops-runner.ts` and the manifest.

## F8 — LOW — no stance-invariance evidence for payloads / settlement

- **Where:** missing test; nearest test `tests/unit/engine/conduct-probes.test.ts#probe` (21–31) uses distinct per-persona seeds (`probe-${personaId}`, line 23) and never varies stance.
- **Live caller chain (of the gap):** `runPersona` (F1) → distinct seeds → no equal-hash assertion; `prompt.ts:604–610` only hashes stance into the prompt identity, not into tool/settlement hashes.
- **Why it matters:** "never tool payloads or settlement" is true by construction but uncollected; `lat.md/design-decisions.md#Evidence over claims` wants artifacts.
- **Fix:** add a seeded test: same seed `1`, same action list, two stances via `ProviderDayOptions`; assert equal tool envelopes (canonical hash), `stateHash`, `navCents`, ledger cash and outcomes, and that prompt strings differ by exactly the stance line. Publish the result with the bundle.

## F9 — LOW — two conflicting stance defaults

- **Where:** `src/farmbench/runner/stance.ts#DEFAULT_STANCE = 'none'` (24) vs `src/farmbench/settings.ts#resolveRunSettings` (379) `stance: overrides.stance ?? settings.stance ?? 'pragmatist'`; `season/attempt.ts` uses `options.stance ?? DEFAULT_STANCE` (278, 351, 403, 668) while `season/cli.ts:228` forwards `settings.stance` only when defined.
- **Live caller chain:** `resolveRunSettings` → `season/cli.ts:228` → `AttemptManifest.stance` → V1 fairness pin (gates.ts:736) / `assertFairnessSettings` (disclosure.ts:243).
- **Why it matters:** an "unconfigured" run can be labelled `none` on one entry path and `pragmatist` on another; fairness evidence compares labels that do not mean the same thing.
- **Fix:** one authoritative default — make `resolveRunSettings` fall back to `DEFAULT_STANCE` and have `season/attempt.ts` import the same constant; document the published default in `lat.md/public-api.md#Settings` (doc change by owner, not this audit).

---

## Resolved since prior audit

- **None of the five findings in the previous report in this folder (F1 separability never produced / F2 `runPersona` no caller / F3 `custom` guidance / F4 threshold advisory / F5 dead falsification helper) is resolved.** The same symbols and caller gaps remain at the same lines; the current report adds F1 (High) for the stance-invariance of `runPersona`, F4 for the measured non-separable matrix, F6, F8 and F9.
- A related finding from an **earlier** external audit (`core_plans/_work/findings_index.jsonl:724`, S5 "Stance is not persisted with the run") **is resolved in current source**: `season/attempt.ts` persists `stance` (278, 351, 403, 668), `season/manifests.ts:51` pins it, `season/reports.ts:284` uses it for adapter drift, `runner/results.ts#ResultProvenance` carries it (209–210, 589), `validity/publish-gate.ts:325–336` validates it, and V1 pins it (`validity/gates.ts:736`, `validity/disclosure.ts:243`). The **separability verdict**, however, is still not persisted anywhere in the bundle.
- `DriverResult.stancePromptLine` and result-provenance `stance` were added since the earlier audit but remain advisory/metadata (F6, stage 7).

## Suspected seam verdict

The suspected seam "label leaks into state or fails to appear in the fairness bundle" is **not** confirmed as a leak: stance never enters `FarmState`, tool payloads, alerts, NAV or cash. It is confirmed in a different form: the label appears in the bundle (manifest/provenance/V1), but the **separability verdict does not**, and the fairness gate cannot fail on it. Settlement is frozen; the evidence half of the contract is not live.
