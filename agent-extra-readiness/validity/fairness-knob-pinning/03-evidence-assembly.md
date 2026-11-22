# Stage 3 — Evidence assembly

## Intended contract

`lat.md/validity-evidence.md#Automated evidence assembly`: "Evidence is assembled from existing artifacts and marked complete only when every section is present." It names `buildValidityEvidence`, `validityEvidenceComplete`, `collectAutomatedValidityEvidence`, `collectArchiveEvidence`, `missingEvidenceSections`, `parseCalibrationEvidence`. `lat.md/design-decisions.md#Evidence over claims` adds that publication requires collected artifacts.

## Live caller trace (all 1036 `.ts` files under `src/`, `scripts/`, `tests/` scanned with retrying reader)

| Symbol | Definition | Live production callers | Verdict |
|---|---|---|---|
| `buildValidityEvidence` (`validity/evidence.ts:48`) | builds sections that were supplied | `evidence.ts:118,124` (internal), re-export `public/ops-validity.ts:9` | Live internally |
| `collectAutomatedValidityEvidence` (`evidence.ts:109`) | collects V6/V7/V9 | `scripts/validity-gates.ts:174,287`, re-export ops barrel | Live |
| `collectArchiveEvidence` (`evidence.ts:148`) | reads archive manifests into V3 rows | `season/reports.ts:231`, `scripts/validity-gates.ts:255` | Live |
| `validityEvidenceComplete` (`evidence.ts:80`) | true when all gates pass | **none** (re-export only) | Dead helper |
| `missingEvidenceSections` (`evidence.ts:86`) | names failing gate ids | **none** (re-export only) | Dead helper; the CLI re-implements it inline at `scripts/validity-gates.ts:298-300` |
| `assertFairnessSettings` (`validity/disclosure.ts:122`) | "enforces fairness reporting" per docs | **none, not even tests** | Dead helper |
| `buildSeedDisclosure` / `assertSeedDisclosure` / `promptParityGate` (`disclosure.ts:63,38,89`) | seed commitment + prompt parity | **tests only** (`tests/unit/validity/scoring-validity.test.ts:302-323`) | Not wired into any run or release path |
| `ValidityVerifiers` (`gates.ts:90`) | independent recomputation | only `gates.ts:184` + tests; **not exported** by `public/ops-validity.ts` | Unreachable from public release surface |

## Probe result

```
AUTO_SECTIONS v6,v7,v9
AUTO_V1_PRESENT false
```

`collectAutomatedValidityEvidence()` (called by `validity:gates --collect` and `--self-check`) never produces V1. The source comment at `evidence.ts:104-108` is explicit: "V6/V7/V9 sections are generated from the live harnesses; externally-derived V1–V5/V8 sections remain opt-in". V1 fairness evidence must be supplied by a human as JSON.

The V1 record itself is not derived from the season: a live-caller scan shows `startStateHash`, `promptHash`, `toolsHash` and `settingsHash` occur **only** in `gates.ts` and `disclosure.ts` type definitions and comparisons — no producer exists in `src/`/`scripts/`. `rulesHash` has a producer (`season/attempt.ts:289` = `canonicalHash(input.runConfig ?? {})`) but it is written to `ResultProvenance`, not to fairness evidence.

## Verdict

- **Works:** `buildValidityEvidence` drops a section when either half of a pair is missing (e.g. V1 needs both `committedSeedSetHash` and `models`), and the gate then fails closed; archive evidence has real production callers.
- **Broken:** V1 is hand-assembled. Three documented helpers are dead, two more are test-only, and the completeness/missing-section helpers the docs advertise are never used by the CLI that actually decides publication.
- **Fix:** add `collectFairnessEvidence(attemptProvenance, committedSeedSetHash)` in `validity/evidence.ts` that derives all fairness hashes from `buildAttemptProvenance` + `stateHash` + `PROMPT_TEMPLATE_HASH` + `exportToolSchemas`; call it from `collectAutomatedValidityEvidence`; replace the CLI's inline missing list (`scripts/validity-gates.ts:298-300`) with `missingEvidenceSections`; wire `assertFairnessSettings` into the same collector; either wire or remove `validityEvidenceComplete` and the disclosure helpers.
- **Evidence chain:** `collectAutomatedValidityEvidence` (evidence.ts:109 → validity-gates.ts:174,287) → `buildValidityEvidence` (evidence.ts:48) → no v1; scanner result table above.
