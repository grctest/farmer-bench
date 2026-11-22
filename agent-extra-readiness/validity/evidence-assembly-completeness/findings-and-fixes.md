# Findings and fixes — evidence-assembly-completeness

Severity order: Critical > High > Medium > Low. Every finding cites either a live-caller chain (with the caller) or a script/dispatcher probe result. Probe ids P0–P6 are defined in [README.md](README.md) and the stage docs.

---

## F1 — Critical: no release path requires a complete evidence bundle

**Suspected seam confirmed.** `scripts/release.ts#runReleaseWorkflow` (release.ts:44-82) executes only `RELEASE_COMMANDS` (release.ts:28-41): release-metadata, security, types, lint, architecture, catalog, golden, cli-help, smoke. It never imports or calls any validity symbol (release.ts:4-8 imports only `version.ts`). `scripts/release-check.ts#runReleaseCheck` lists `'validity:gates'` in `REQUIRED_SCRIPTS` (release-check.ts:20-31) but only tests that the script *string exists* in `package.json` (release-check.ts:70-72); it never runs the script. The aggregate `check` script in `package.json` also omits `validity:gates`.

**Live-caller chain:** `bun run release` → `scripts/release.ts:133-134` → `runReleaseWorkflow` → nine `execute(...)` calls (release.ts:64-69). There is no edge from this chain to `validityEvidenceComplete`, `missingEvidenceSections`, `validityReleaseReport`, or `scripts/validity-gates.ts`. The completeness helpers' chain ends at the public barrel: `evidence.ts:80/86` → `public/ops-validity.ts:14/13` → `public/validity.ts:3` → `index.ts:16` (and `ops-surface.ts:7` → `public/ops.ts:3`).

**Probe:** P5 — `runReleaseWorkflow` with an injected runner returned `release ok=true steps=9`, `mentions validity=false`, even while P1's bundle had `publishable=false, missing=[V1,V2,V3,V4,V5,V8]`.

**Fix:**
1. In `scripts/release.ts`, import `{ validityEvidenceComplete, missingEvidenceSections }` from `../src/farmbench/validity/evidence.ts` (or call `validityReleaseReport` on a collected bundle) and add a first-class release step:
   `{ name: 'validity-evidence', command: ['bun','scripts/validity-gates.ts','--collect', ...evidenceArgs] }` to `RELEASE_COMMANDS`, before `release-metadata`.
2. In `runReleaseWorkflow`, after the loop, gate `ok` on completeness as well as exit codes: read the `--out` evidence artifact (wire `--out` in the new step), then
   `const evidenceComplete = validityEvidenceComplete(evidence); if (!evidenceComplete) results.push({name:'validity-complete', command:['validityEvidenceComplete'], exitCode:1});`
   and include `missingEvidenceSections(evidence)` in `ReleaseWorkflowResult` / `dist/release.json` so a block is observable.
3. In `package.json`, add `validity:gates -- --collect` to the `check` script (or add `bun run validity:gates -- --collect` as a named step) so the aggregate gate cannot pass on an incomplete bundle.
4. In `scripts/release-check.ts#REQUIRED_SCRIPTS`, keep the `validity:gates` entry but add a check that `runReleaseWorkflow`'s `RELEASE_COMMANDS` contains a validity step, so the script-existence check cannot silently drift again.

---

## F2 — High: `--base` masks live dominance/security checks and can disable deterministic collection

`src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (evidence.ts:122-136) prefers base values for two "automated" sections: `base.dominance ?? collectDominanceEvidence()` and `base.security ?? capabilityEnforcementReport(...)`. Its `collectDeterministicChecks` flag (evidence.ts:113-118) skips V6/V7/V9 entirely and returns the base as-is. `scripts/validity-gates.ts#runCollection` (validity-gates.ts:287-292) spreads `...base` into that call, so the operator base controls the flag; only `exploits` is hard-injected after the spread (validity-gates.ts:280-292).

**Live-caller chain:** `scripts/validity-gates.ts:79-81` (`main`) → `runCollection` → `collectAutomatedValidityEvidence` (validity-gates.ts:287) → `base.dominance` / `base.security` / `base.collectDeterministicChecks` (evidence.ts:113-135).

**Probe:** P2 — supplying `base-mask.json` produced V7 `obviousRiskFreeDominant=true` and V9 `declaredToolsOnly=false; forbidden=supplied; secrets=supplied` (exit 1), replacing the passing live V7 (23 strategies) and V9 from P0. P3 — `collectDeterministicChecks:false` plus a nine-section base produced `publishable=true, missing=[], exit 0`, with V7 from base and only V6 live (`27/27`).

**Fix:**
1. In `scripts/validity-gates.ts#runCollection`, whitelist base keys for externally-derived sections only:
   `const { committedSeedSetHash, models, outcomes, archives, golden, referencePolicy, calibration } = base as ValidityEvidenceInput;`
   then pass exactly those (plus computed `exploits`, `dominance`, `security`) to `collectAutomatedValidityEvidence`. Never spread unknown base keys.
2. Remove `collectDeterministicChecks` and `secrets`/`publicPayloads` from the `--collect` base path's authority: pin `collectDeterministicChecks: true` in `runCollection`'s call, and accept scan inputs only via dedicated CLI flags if needed.
3. In `collectAutomatedValidityEvidence`, drop the `base.exploits ??`, `base.dominance ??`, `base.security ??` fallbacks for the deterministic sections (or require an explicit `allowUnverifiedDeterministic: true` opt-in that emits a `sources: 'asserted'` marker).
4. Add a `sources` map to `CollectedEvidence` (`'live' | 'supplied'`) and have `validityEvidenceComplete` return false (or a distinct `advisory` state) when any of V6/V7/V9 is `supplied` in a release context.

---

## F3 — High: `missingEvidenceSections` reports failing sections as missing and has no blocking consumer

`src/farmbench/validity/evidence.ts#missingEvidenceSections` (evidence.ts:86-92) filters `!result.pass`, so it returns failing *and* absent gate ids. Its doc comment claims it "summarizes missing gate sections for a CI artifact." `scripts/validity-gates.ts#runCollection` recomputes the same semantics inline (validity-gates.ts:298-300) and prints `missing`, but no release path consumes that array.

**Live-caller chain:** helper chain ends at `evidence.ts:86` → `public/ops-validity.ts:13` → `public/validity.ts:3` → `index.ts:16` (no production caller). Inline chain: `main` (validity-gates.ts:79-81) → `runCollection` → `output.missing` (validity-gates.ts:298-300) → stdout only.

**Probe:** P2 — V7 and V9 were supplied but failing, yet `missing` included `"V7","V9"`. P1/P0 correctly listed absent sections only because no base supplied them.

**Fix:**
1. Implement `missingEvidenceSections` as the set of absent sections, not failing gates, e.g. gate on the evidence shape:
   `const absent = ['v1','v2','v3','v4','v5','v6','v7','v8','v9'].filter(k => evidence[k as keyof ValidityEvidence] === undefined); return absent.map(toGateId);`
   (V1 additionally absent when `v1` lacks `committedSeedSetHash`/`models`, which `buildValidityEvidence` already prevents).
2. Add a separate `failingEvidenceSections` for present-but-failing gates; emit both in `runCollection`'s output.
3. Consume `missingEvidenceSections` in `runReleaseWorkflow` (F1 fix) so a nonempty array is a hard block with a specific gate-id list, not advisory JSON.

---

## F4 — Medium: published completeness helpers have zero live callers

`validityEvidenceComplete` (evidence.ts:80) and `missingEvidenceSections` (evidence.ts:86) exist only as definitions plus barrel re-exports. A repo-wide caller trace across `src/`, `scripts/`, `tests/` found no invocation in an app path. This is the exact "published helper with no caller" defect the prompt asks to record.

**Live-caller chain:** definition → re-export (`public/ops-validity.ts:14/13` → `public/validity.ts:3` → `index.ts:16`; also `ops-surface.ts:7` → `public/ops.ts:3`) → **end**. Compare `buildValidityEvidence`, which has real callers at evidence.ts:118/124, and `validityReleaseReport`, which has real callers at evidence.ts:81/89 and validity-gates.ts:105/175/293.

**Probe:** `helper-probe.ts` importing from `src/farmbench/index.ts` returned `p1-partial complete=false missing=[V1,V2,V3,V4,V5,V8]` and `p3-full-nolive complete=true missing=[]` — the helpers work only when an external script calls them explicitly.

**Fix:** wire both into `runReleaseWorkflow` (F1) and add a CLI `farmbench validity:check` command or a `--publish` path in `scripts/validity-gates.ts` that calls them directly; add a test asserting a release step calls `validityEvidenceComplete` rather than only checking helper behavior in isolation.

---

## F5 — Medium: orientation docs do not enumerate the nine mandatory sections

`lat.md/validity-evidence.md#Automated evidence assembly` names the helpers but not the `v1`–`v9` keys; `lat.md/validity.md#Publication gates` says "Nine gates" but then lists ten topics (gates.ts:169-179 `GATE_NAMES` shows "horizon" is part of V5, not its own gate); `README.md` never mentions evidence completeness. An agent cannot discover what a complete bundle requires without reading source.

**Evidence:** doc files `lat.md/validity-evidence.md:43-47`, `lat.md/validity.md:7-11`, `README.md:1-52`; source `src/farmbench/validity/gates.ts:148-161,169-179`.

**Fix:** add a V1–V9 table (id, section key, evidence type, automated vs opt-in) to `lat.md/validity-evidence.md#Automated evidence assembly`, cross-link it from `lat.md/validity.md#Publication gates`, correct the ten-topics sentence, and add a one-paragraph "publishing requires a complete bundle" note (with the exact command) to `README.md`. After F1 lands, document the new release step in the same table.

---

## F6 — Low: `validityEvidenceComplete` has a tautological length check

`report.results.length === 9` (evidence.ts:82) can never be false because `evaluateValidityGates` unconditionally returns nine results (gates.ts:186-234). It gives a false impression of an independent nine-section presence check.

**Probe:** P4 helper probe returned `complete=true` for P3 even though V7/V9 were supplied from base and V6 was the only live section — the length clause adds no protection.

**Fix:** replace with an explicit required-id check in `evidence.ts`:
`const ids = report.results.map(r => r.id); return report.publishable && REQUIRED_GATE_IDS.every(id => ids.includes(id));`
and export `REQUIRED_GATE_IDS` from `gates.ts` so the list has one source of truth.

---

## Verified-working controls (no fix — preserve)

- `buildValidityEvidence` omits absent sections; `--collect` on a partial base reports `missing=[V1,V2,V3,V4,V5,V8]` and exits 1 (P0/P1).
- `evaluateValidityGates` calls `missing()` for every absent section (gates.ts:189-233), so absent evidence fails closed.
- `--collect` `missing` array names specific gate ids and `--out` persists evidence (validity-gates.ts:298-306).
- The fixed-seed 365-day simulation and dispatcher work: `--seed 1` smoke advanced 4 phases; no-op and scripted runs each completed 1460 ticks with distinct NAVs (P6). This confirms the season is live; only its publication/evidence seam is broken.
