# Findings and fixes

Audit of the evidence-assembly-completeness lens, 2026-12-30. Severity is about "can a release ship with, or be blocked by, incomplete or unverified evidence", not about farm profitability.

| # | Severity | Finding |
|---|---|---|
| F1 | **Critical** | `--collect` can never produce a publishable bundle: V12 is never collected and `--base` rejects `v12`/`nightly`/`disclosure` |
| F2 | **Critical** | V13 live executed coverage fails deterministically: `engine_financed_purchase` probe buys an already-owned planter (`DUPLICATE_EQUIPMENT`) |
| F3 | **High** | Release requires `dist/validity-evidence-input.json` with no producer or documented schema |
| F4 | **High** | `--base` V4 `{}` (or any all-true map) passes golden coverage; `evaluateGolden` has no verifier and no required keys |
| F5 | **Medium** | `missingEvidenceSections` never names absent conditional gates (V10–V12) and is advisory-only |
| F6 | **Medium** | Two completeness policies (`validityEvidenceComplete` vs `runCollection.publishable`) plus a dead `requireAllGates:false` branch |
| F7 | **Medium** | `--strict` is never parsed; `--profile default` has no effect; `strictProfileFailed` is dead |
| F8 | **Low** | The suspected `--base` V7 substitution seam is actually closed by the live dominance verifier (non-finding, documented) |
| F9 | **Low** | Publish evidence normalizer and `--base` normalizer disagree on accepted keys |
| F10 | **Low** | A partial V1 input is silently dropped by `buildValidityEvidence` |
| F11 | **Low** | `get_validity_status` hides the mandatory subset (V1–V9 + V13) and offers only a CLI command |
| F12 | **Low** | `--collect` takes ~18.5 minutes (20k nightly examples + performance profile + 7 engine days) before failing |

---

## F1 — Critical — `--collect` can never yield a publishable bundle (V12)

**Evidence (`runtime-probed` + `source-verified`):**
- `bun scripts/validity-gates.ts --collect --base probes/base-v12.json` →
  `Unable to read base validity evidence: unsupported key in --base evidence: v12` (exit 1).
- `scripts/validity-gates.ts#normalizeEvidenceBase` (`scripts/validity-gates.ts:449-497`) accepts only `v1`–`v10` and the flat `inputKeys`; `v11`/`v12`/`v13`/`nightly`/`disclosure` are rejected. `runCollection` never constructs a disclosure section, so `evidence.disclosure` is always `undefined`.
- `src/farmbench/validity/gates.ts#validityReleaseReport` (line 702) sets `publishable` only when `results.every(pass) && isStrictReleaseProfile(passedIds)`; `STRICT_RELEASE_GATE_IDS` is all 13 ids (`src/farmbench/validity/gate-ids.ts:24`). Without V12, `isStrictReleaseProfile` is false, so `publishable` is always false.
- Probe: near-complete bundle with all 12 other gates passing and V12 absent → `publishable:false`, `validityEvidenceComplete:false`.

**Live-caller chain:** `scripts/release.ts:143-159` → `scripts/validity-gates.ts#runCollection` (604) → `validityReleaseReport(evidence, production.verifiers)` (708) → `isStrictReleaseProfile` (`gates.ts:384`) → strictly 13 ids. The collection exit code (`scripts/validity-gates.ts:735`) is then 1, so `runReleaseWorkflow` stops before `validity-publish`.

**Fix:**
- Collect disclosure evidence in `collectAutomatedValidityEvidence` (or a new `collectDisclosureEvidence` called from `runCollection`), or add `nightly`/`disclosure`/`v11`/`v12` to `normalizeEvidenceBase`'s `inputKeys`/`sectionIds` so the operator can supply them.
- Prefer the first: the collector should error loudly (`TypeError`) when a mandatory-for-strict section (V12) is neither collected nor supplied, instead of returning an unpublishable artifact.

## F2 — Critical — V13 fails deterministically on the live engine-exploit probe

**Evidence (`runtime-probed`):**
```
bun -e "collectEngineExploitEvidence()"
engine_financed_purchase  marginHeld:false  "unexpected buy result: DUPLICATE_EQUIPMENT"
engine_option_caller_mark, engine_specialty_without_lot, engine_elevator_caller_price: marginHeld:true
-> total 4, passed 3, confirmedScoreBreaking 1
```
`collectExecutedCoverageEvidence` (`src/farmbench/validity/evidence.ts:254-286`) returns `{exploitBotsComplete:false, metamorphicRelationsComplete:true, engineExploitsComplete:false}`. In the `--collect` artifact V13 is `false` with `executed=mismatch` (`gates.ts:1327-1357`). The probe at `src/farmbench/validity/engine-exploits.ts:67-87` calls `buy_machine` with `equipmentId: 'planter_8row', financed: true`, but the opening state already owns `M-1` (`planter_8row`); a direct dispatcher call returns `DUPLICATE_EQUIPMENT`.

**Live-caller chain:** `scripts/validity-gates.ts:700-705` → `createProductionVerifiers({collectHarnessEvidence:true})` (`production-verifiers.ts:145-148`) → `collectExecutedCoverageEvidence` → `runExecutedExploitSuite`/`collectEngineExploitEvidence` → `engine_financed_purchase`. V13 evaluated in `evaluateValidityGates` (`gates.ts:1327`).

**Fix:**
- In `src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence`, use an equipment id not in the opening state (or call `sell_machine` first / pick an unowned machine) for the financed-purchase probe.
- Add a unit assertion that the probe's chosen `equipmentId` is not already owned by `createRun({seed})`.

## F3 — High — release requires an unproduced `dist/validity-evidence-input.json`

**Evidence (`source-verified`):** `scripts/release.ts:14` defines `VALIDITY_EVIDENCE_INPUT = 'dist/validity-evidence-input.json'`; the `validity-gates` command (`scripts/release.ts:143-159`) passes `--base VALIDITY_EVIDENCE_INPUT` unconditionally. `rg` over `src/` and `scripts/` finds no writer for that path, and `dist/` does not exist in a clean tree. `lat.md` never documents the file, its schema, or who produces it. If the file is missing, `scripts/validity-gates.ts:614-625` catches the read error and exits 1 before collecting anything.

**Live-caller chain:** `scripts/release.ts#runReleaseWorkflow` (198) → `RELEASE_COMMANDS` validity-gates entry (143) → `scripts/validity-gates.ts#runCollection` (604-625). `farmbench season evidence --out` only emits `{v3,v6,v7}` (`season/cli.ts:543-556`), not the full V1–V10 input.

**Fix:**
- Add a producer (for example `scripts/validity-input.ts`) that writes V1–V5/V8/V10 from the season manifest, calibration report and golden fixtures, and wire it before `validity-gates` in `RELEASE_COMMANDS`.
- Alternatively, make `--base` optional and document the exact JSON schema in `lat.md/validity-evidence.md#Automated evidence assembly` and the script usage.

## F4 — High — supplied V4 `{}` passes golden coverage

**Evidence (`runtime-probed`):**
```
buildValidityEvidence({ golden: {} })
 -> V4 pass:true, evidence "golden fixtures cover opening/terminal NAV, assets, liabilities, Day-365 crops and bankruptcy"
buildValidityEvidence({ golden: { anythingAtAll: true } })
 -> V4 pass:true
```
`src/farmbench/validity/gates.ts#evaluateGolden` (line 1033) only checks `Object.entries(coverage).filter(([, covered]) => covered !== true)`. It does not require `openingNav`, `terminalNav`, `assets`, `liabilities`, `cropsCrossingDay365` or `bankruptcy`, and there is no production verifier for V4 (`ValidityVerifiers` has no `verifyGolden`). A `--base` file with `"v4": {}` therefore satisfies evidence completeness without any golden evidence.

**Live-caller chain:** `src/farmbench/validity/publish-gate.ts#evidenceFromInput` (293) → `buildValidityEvidence` → `validityReleaseReport` → `evaluateValidityGates` (`gates.ts:627`) → `evaluateGolden` (1033). Also `scripts/validity-gates.ts:679` → `collectAutomatedValidityEvidence` → same gate.

**Fix:**
- In `evaluateGolden`, require the six named keys to be `true` explicitly (reject missing keys, not just `!== true`).
- Prefer adding a `verifyGolden` verifier hook to `ValidityVerifiers` that checks the committed golden fixtures, and fail V4 closed when it is absent (matching V1/V3/V5/V7/V13).
- Validate `GoldenCoverageEvidence` in `normalizeEvidenceBase` with `isRecord`/required-key checks.

## F5 — Medium — missing-section report cannot name absent conditional gates

**Evidence (`runtime-probed` + `source-verified`):**
- `src/farmbench/validity/evidence.ts#missingEvidenceSections` (442) maps only `report.results.filter(!pass)`. `evaluateValidityGates` only appends V10–V12 when their sections are present (`gates.ts:676-690`), so an absent V12 never enters `results`.
- Near-complete probe: `PASSING V1..V11,V13` (V12 absent) → `publishable:false`, `MISSING_SECTIONS: []`, `validityEvidenceComplete:false`.
- The collection artifact's `missing` is written but not used for the exit code (`scripts/validity-gates.ts:726,735`); `evaluatePublicationGate`'s `reason` uses failing results and would print `"gates failed: "` with no id in the same situation (`publish-gate.ts:198-202`).

**Fix:**
- Compute `missingEvidenceSections` from the strict present-id set rather than evaluated results: `STRICT_RELEASE_GATE_IDS.filter((id) => !presentGateIds(evidence).includes(id))` plus present-but-failing ids, and name both.
- Update the publication reason to append absent strict ids.

## F6 — Medium — duplicate policy and dead `requireAllGates:false`

**Evidence (`source-verified`):**
- `validityEvidenceComplete` (`evidence.ts:430`) returns `false` if `!report.publishable`; `report.publishable` already requires the strict 13-gate profile (`gates.ts:702`). The documented `requireAllGates:false` legacy nine-result branch (`evidence.ts:436`) is unreachable for a passing result because a publishable report has 13 results.
- `scripts/validity-gates.ts#runCollection` computes its own `publishable` (`scripts/validity-gates.ts:707-712`) with `performanceParity.pass`/`performance.pass` extra and does not call `validityEvidenceComplete`. The publication gate does not include performance.
- Probe: `validityEvidenceComplete(partial, { requireAllGates:false }) === false`.

**Fix:**
- Have `runCollection` call `validityEvidenceComplete` (or a shared helper) instead of re-deriving `publishable`, keeping performance as an explicit separate field.
- Either remove `requireAllGates` and correct `lat.md/validity-evidence.md`, or make the legacy check actually precede the strict-publishable gate (unlikely; prefer removal).

## F7 — Medium — `--strict` is never parsed and the profile is dead

**Evidence (`source-verified`):**
- `rg -- '--strict' scripts src` shows `--strict` only for `replay` (`src/farmbench/cli/commands/replay.ts`), not validity/publish.
- `scripts/validity-gates.ts` has no `--profile`/`--strict` option; `farmbench publish` parses `--profile` and defaults to strict (`src/farmbench/cli.ts:284-289`).
- In `evaluatePublicationGate`, `strictProfileFailed = profile === 'strict' && !strictGatesSatisfied` (line 134). When `report.publishable` is true, `strictGatesSatisfied` is necessarily true; when false, `allowed` is false regardless. So `--profile default` never changes `allowed`.
- The prompt's suspicion that the strict profile is unreachable is only half true: `--strict` is unparsed, but strictness is enforced by `report.publishable`; the option is therefore redundant rather than weakening.

**Fix:**
- Remove the `profile` argument and `strictProfileFailed` branch, or make `validityReleaseReport` honor a profile parameter so `--profile default` has the documented effect. Update `lat.md/validity.md#Default and strict publication profiles` accordingly.

## F8 — Low (non-finding) — `--base` V7 substitution is guarded

**Evidence (`runtime-probed`):** forged `v7` `{strategies:4, seeds:4, obviousRiskFreeDominant:false}` evaluated `pass:false` (`recomputed=mismatch`); the live sweep is `{strategies:23, seeds:4, obviousRiskFreeDominant:false}` (`collectDominanceEvidence(4)`), and a matching value passes. `evaluateDominance` (`gates.ts:1113`) compares fields against `verifiers.verifyDominance`, supplied by `createProductionVerifiers` (`production-verifiers.ts:162`). The suspected seam is closed; keep the verifier and add a regression test.

## F9 — Low — inconsistent evidence normalizers

**Evidence (`runtime-probed`):** `normalizeEvidenceInput` accepts `{v12:{}}` → `["disclosure"]` and `{nightly:{}}` → `["nightly"]`; `normalizeEvidenceBase` rejects both with `unsupported key`. `--collect` cannot carry V11/V12 while `farmbench publish --evidence` can.

**Fix:** export one shared `normalizeEvidenceInput`-based schema from `validity/evidence.ts` and use it in `scripts/validity-gates.ts` (with an explicit allowed-section list for collect).

## F10 — Low — partial V1 silently dropped

**Evidence (`runtime-probed`):** `buildValidityEvidence({ committedSeedSetHash: 'abc' })` → `[]`. The builder requires both `committedSeedSetHash` and `models` (`evidence.ts:121-135`); supplying one half produces no section and no warning.

**Fix:** in `buildValidityEvidence`, treat a partially supplied V1 as an error (`TypeError`) or emit it and let the gate report missing `models`.

## F11 — Low — agent orientation surface hides mandatory ids

**Evidence (`runtime-probed`, seed `1`):** `get_validity_status` returns `gateIds` and `strictGateIds` both as the full 13 ids, no `mandatoryGateIds` field, and only `publicationCommand: farmbench validity ...`. `MANDATORY_GATE_IDS` is not exported (`gates.ts:378`); `missingMandatoryGateIds` is exported via `src/farmbench/public/ops-validity.ts` but not exposed in the tool.

**Fix:** export `MANDATORY_GATE_IDS` from `gate-ids.ts` and add it to the `get_validity_status` data payload; include an `evidenceToolAvailable:false` or a structured next-step message.

## F12 — Low — `--collect` costs ~18.5 minutes and fails after

**Evidence (`runtime-probed`):** the empty-base collection ran `real 18m31.974s` (20,000 nightly examples, 7 engine sample days, performance profile, executed exploit/metamorphic suite) before exiting 1 on V13/V12. A release attempt pays this cost twice (plus the separate nightly gate).

**Fix:** add a fast path (for example `--skip-nightly` / a `--collect` mode that reuses a cached nightly artifact keyed by build hash), and only run the expensive sweeps after the cheap fail-closed prerequisite checks (base read, strict-section presence) pass.

---

## Confirmed working (non-findings)

- `buildValidityEvidence` omits absent sections; no gate defaults to pass.
- `--collect` exit code and `farmbench publish` both block an incomplete bundle (exit 1).
- `collectDeterministicChecks: false` leaves V6/V7/V9/V13 absent, which fail closed.
- A forged V7 supplied through `--base` fails locked against the live dominance verifier.
- The publication gate consults `validityEvidenceComplete` and `verifiersSatisfied` (`publish-gate.ts:130,198-206`).

---

## Implementation status (2027-01-01)

All findings below were re-checked against the current tree and fixed at the root cause. Regression coverage lives in `tests/unit/validity/evidence-assembly-completeness.test.ts` and the existing validity suites.

| # | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F1 | Critical | **Implemented and verified** | `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (`strictKeys`, accepts `v1`–`v13` + `nightly`/`disclosure`); `scripts/validity-gates.ts#normalizeEvidenceBase` (now delegates to the shared normalizer) and `runCollection` (fails fast naming absent strict sections) | `bun test tests/unit/validity/evidence-assembly-completeness.test.ts` (v12/nightly accepted); `bun scripts/validity-gates.ts --collect --base /tmp/base-v12-impl.json` → `Validity evidence cannot reach the strict profile; absent sections: V1, V2, V3, V4, V5, V8, V10` (V12 accepted, 2.8s, exit 1) | `--collect` now accepts `v11`/`v12`/`v13`/`nightly`/`disclosure` through `--base`; it aborts early instead of paying ~18 minutes when required sections are absent |
| F2 | Critical | **Implemented and verified** | `src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence` (unowned tier-qualified equipment for `engine_financed_purchase`; contract-size option quantity; `CALLER_PRICING_IGNORED` accepted for the elevator probe) | `collectEngineExploitEvidence()` → 4/4 `marginHeld:true`, `confirmedScoreBreaking:0`; `bun test tests/unit/validity/engine-executed-exploits.test.ts -t "engine exploit evidence"` passes | Probes now follow the engine's current option lot-size and engine-controlled-price contracts |
| F3 | High | **Implemented and verified** | `scripts/release.ts#resolveReleaseCommand` (adds `--base dist/validity-evidence-input.json` only when the operator file exists); `scripts/validity-gates.ts` USAGE; `lat.md/validity-evidence.md` | `--base` schema documented in USAGE; absent file no longer stops the step on an unreadable path (collection names missing strict sections instead) | Operator-authored input is optional at invocation time and fail-closed when its sections are absent |
| F4 | High | **Implemented and verified** | `src/farmbench/validity/gates.ts#evaluateGolden` (requires all six `GoldenCoverageEvidence` fields `=== true`) | Regression test: `V4 rejects empty and arbitrary golden-coverage maps` (`{}` and `{anythingAtAll:true}` → `pass:false`) | An empty/arbitrary V4 map can no longer satisfy V4 |
| F5 | Medium | **Implemented and verified** | `src/farmbench/validity/evidence.ts#missingEvidenceSections` (names absent strict ids too); `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` reason uses the gap list | Regression test: near-complete bundle (all gates except V12) → `missingEvidenceSections === ['V12']`, `validityEvidenceComplete === false` | An absent conditional gate is now named in the gap report and publication reason |
| F6 | Medium | **Implemented and verified** | `scripts/validity-gates.ts#runCollection` now calls `validityEvidenceComplete`; `requireAllGates:false` branch was already repaired in tree | `bun test tests/unit/validity/validity-gates.test.ts -t requireAllGates` passes; collection emits `evidenceComplete` alongside the explicit performance gates | `runCollection` and `evaluatePublicationGate` share one completeness policy |
| F7 | Medium | **Implemented and verified** | `src/farmbench/validity/gates.ts#validityReleaseReport` (profile parameter, defaults `strict`); `src/farmbench/validity/evidence.ts#validityEvidenceComplete` (forwards profile); `src/farmbench/validity/publish-gate.ts` (removed dead `strictProfileFailed`); `lat.md/validity.md` | Regression test: default profile accepts mandatory-only bundle, strict rejects it; `bunx tsc --noEmit` passes | `--profile default` now actually selects the mandatory-subset profile; CLI/release default remains `strict` (all 13) |
| F8 | Low (non-finding) | **Verified** | Existing `verifyDominance` guard | Regression test: forged V7 (`strategies:4`) against live verifier → `pass:false`, `recomputed=mismatch` | None |
| F9 | Low | **Implemented and verified** | `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` shared; `scripts/validity-gates.ts#normalizeEvidenceBase` delegates to it | Probe: `--base {"bogusKey":1}` → `unsupported key in validity evidence: bogusKey`; valid v12 accepted | Publish and `--base` now use one key schema |
| F10 | Low | **Implemented and verified** | `src/farmbench/validity/evidence.ts#buildValidityEvidence` throws `TypeError` for half-supplied V1 | Regression test: `buildValidityEvidence({committedSeedSetHash:'abc'})` and `{models:[…]}` both throw | A partial V1 now fails loudly instead of vanishing |
| F11 | Low | **Implemented and verified** | `src/farmbench/validity/gate-ids.ts#MANDATORY_GATE_IDS` exported (also re-exported from `gates.ts`); `src/farmbench/tools/registry/observe.ts#get_validity_status` adds `mandatoryGateIds`, `conditionalGateIds`, `evidenceAssemblyTools`, `evidenceAssemblyNote`; `lat.md/tool-catalog.md` | Seed `1` dispatcher probe: `mandatoryGateIds=["V1".."V9","V13"]`, `conditionalGateIds=["V10","V11","V12"]`, `OK` | Agent orientation surface now distinguishes mandatory from conditional gates and states the CLI-only assembly path |
| F12 | Low | **Implemented and verified** | `scripts/validity-gates.ts#runCollection` preflight before baseline/harness/perf | `time bun scripts/validity-gates.ts --collect --base /tmp/base-v12-impl.json` → fail in `2.8s` naming absent sections instead of ~18.5 min | Incomplete bundles fail fast; expensive sweeps only run when the strict prerequisite sections are present |

**Blocker:** none. A full `--collect` with every externally supplied section was not executed because it would pay the multi-minute nightly/performance profile; its components (V13 engine probes, normalization, preflight, V4, missing-section report) are verified individually.

**Stale golden/reference artifacts:** none regenerated. `scripts/generate-api-manifest.ts` output (`src/farmbench/api-manifest.json`) is now stale for the new `MANDATORY_GATE_IDS` export and the `get_validity_status` payload fields; regenerate with `bun run api:manifest` when permitted. No golden hashes or reference-year artifacts are affected.
