# Findings and fixes — fairness-knob-pinning farmer

Three open findings. The suspected "all-null fairness knobs satisfy V1" seam is FIXED and removed from the count.

## F-02-01 (HIGH) — Collected fairness evidence is discarded by the publish CLI

**Claim under audit:** The collect→publish workflow should let a season-produced fairness section reach V1.

**Live-caller chain / source:** `scripts/validity-gates.ts:280-326` emits nested `evidence.v1` → `cli.ts:212-219` → `publish-gate.ts:77-85` `evidenceFromInput` → `evidence.ts:52-87` `buildValidityEvidence` (flat keys only).

**Evidence:** [runtime-probed] nested evidence → all V1–V10 "required evidence was not supplied"; flat evidence with the same V1 section → V1 actually evaluated.

**Agent impact:** V1 can never pass from the artifact an agent/operator naturally produces; publication is blocked for a shape reason, not an evidence reason.

**Exact fix:** Normalize nested `ValidityEvidence` in `evidenceFromInput`, validating each section before accepting it.

## F-02-02 (MEDIUM) — No live producer constructs `FairnessModelEvidence`

**Claim under audit:** Prompt stage 3 requires each knob backed by a pinned evidence section from a seeded run.

**Live-caller chain / source:** Repo-wide grep: `FairnessModelEvidence` appears only in `gates.ts:45-58,278-339`, `evidence.ts:20,33`, `disclosure.ts:107-116` and the public barrel — no constructor. `collectAutomatedValidityEvidence` (`evidence.ts:123-151`) auto-fills V6/V7/V9 only.

**Evidence:** [source-verified] grep + caller chain; [runtime-probed] gate probes work only with hand-built records.

**Agent impact:** The agent cannot produce fairness evidence without hand-authoring attestations, which the persona forbids.

**Exact fix:** Implement `collectFairnessEvidence` from `buildSeedDisclosure`/`assertFairnessSettings`/run manifest and call it from the automated collector.

## F-02-03 (LOW) — Catalog and calibration are not explicit pinned knobs

**Claim under audit:** Prompt stage 2 enumerates prices, rules, catalog and calibration as observation-changing knobs.

**Live-caller chain / source:** `FairnessModelEvidence` (`gates.ts:45-58`) has six hashes and five knobs but no `catalogHash`/`calibrationHash`; `assertFairnessSettings` (`disclosure.ts:136-149`) compares the same set.

**Evidence:** [source-verified] field list comparison above.

**Agent impact:** A catalog or calibration value change not reflected in the existing hashes would evade V1.

**Exact fix:** Add explicit `catalogHash` and `calibrationHash` fields and include them in both comparison sites.


## Now-fixed items (removed from the open finding count)

- **F-02-R1 — All-null knobs satisfied V1 — FIXED:** `knobsSet` (`gates.ts:308-319`) requires all five knobs non-null and `knobsPresent` gates the pass (`:319,330`). [runtime-probed] nullKnobs evidence → V1 fail with `runKnobsPinned=false`; pinned → pass with verifier, fail without. [committed-artifact] `285efe96` (2026-11-24), stance check `d65e9624` (2026-11-28).
- **F-02-R2 — Evidence sections optional in type only — RESOLVED:** `ValidityEvidence` sections are optional (`gates.ts:152-168`) but `missing()` marks absent sections failing (`:533-535`) and `validityEvidenceComplete` requires a publishable report (`evidence.ts:90-96`). [runtime-probed] empty evidence 9/9 fail.
