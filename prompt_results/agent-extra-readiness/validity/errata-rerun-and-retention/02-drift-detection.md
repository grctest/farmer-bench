# Stage 2 - Drift detection

## What this stage asks

Change `rulesHash` or `scoringHash` in provenance and check whether `detectAdapterDrift` flags a new-entry requirement, and whether that flag forces a separate leaderboard entry anywhere.

## What the docs promise

`lat.md/validity-evidence.md#Archive and drift comparison` (line 47): `detectAdapterDrift` "validates both provenance records and compares six dimensions - provider, model key, settings ..., rules hash, catalog hash and scoring hash - setting `requiresNewEntry` when any changes, which forces a separate leaderboard row rather than a silent cross-model merge."

`lat.md/validity.md#Publication gates` (line 11) and `lat.md/validity-evidence.md#Capabilities and disclosure` (line 29) put the disclosure gate (V12) behind `evaluateDisclosureGate`, which is described as recomputing seed commitment, prompt parity and an optional profile-parity verifier.

## What the code does

### The drift function itself works

`src/farmbench/validity/bundles.ts#detectAdapterDrift` (lines 86-116) validates both provenances with `validateResultProvenance` and compares provider, model key, settings (`modelSettingsJson`, `engineBuildHash`, `cliRunnerIdentity`), rules, catalog and scoring hashes. A changed `rulesHash` or `scoringHash` sets `requiresNewEntry: true`. This part is correct; it is covered by `tests/unit/validity/scoring-validity.test.ts` (line 412, changing `modelKey`).

### But nothing consumes the flag

Live-caller chain, traced from the definition:

1. `detectAdapterDrift` is called only by `src/farmbench/validity/bundles.ts#assertSameAdapterEntry` (line 122).
2. `assertSameAdapterEntry` is called only by `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` (line 191), and only in its optional `adapter` branch. It is re-exported from `disclosure.ts` (line 28) but not re-exported on any public barrel.
3. `evaluateDisclosureGate` is called only by `src/farmbench/validity/gates.ts#evaluateDisclosure` (line 681), which passes three arguments - `disclosure.input`, `disclosure.first`, `disclosure.second` - and never the fourth `adapter` argument. So the adapter branch is unreachable from the gate.
4. V12 itself is emitted only when `ValidityEvidence.disclosure` is supplied (`src/farmbench/validity/gates.ts#evaluateValidityGates`, lines 590-601). No production collector supplies it:
   - `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (lines 458-506) fills V6/V7/V9/V13 and passes through caller sections only.
   - `scripts/validity-gates.ts#normalizeEvidenceBase` (lines 435-509) accepts section ids `v1`..`v10` only (lines 460-471); a `v12` key in `--base` evidence is rejected as "unsupported key".
   - `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` supplies no `verifyProfileParity` (grep over `src`, `scripts`, `tests` finds only the `gates.ts` declaration and use).
   - `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs` has no flag that produces a disclosure section.

The only other place a rules/catalog/scoring mismatch could be caught is the leaderboard. `src/farmbench/runner/results.ts#buildLeaderboard` does refuse mixed provenance identity (lines 1187-1199), but `src/farmbench/season/reports.ts#manifestsToResultRecords` (lines 207-232) calls `createRunResultRecord` without a provenance argument, so every record on a season board has `provenance === undefined` and the identity key is the same all-null JSON. The season-specific `src/farmbench/season/reports.ts#assertNoAdapterDrift` (lines 296-311) checks provider/model key, `promptTemplateHash`, `modelSettings`, stance and inspection probability only - not rules, catalog or scoring.

### Archive comparison sibling

`src/farmbench/validity/bundles.ts#compareRunArchives` has no production caller either (grep over `src`, `scripts`: only the definition and tests). It is a well-formed diff, but it is not wired to any publication or replay decision.

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| H-2 | High | V1's rules binding is an operator echo: `committedRulesHash` is compared to `--rules-hash`/`FARMBENCH_RULES_HASH`, never to source, and `catalogHash` is checked by no gate. A pre-change evidence file can pass V1 by repeating its own old hash. |
| M-1 | Medium | `detectAdapterDrift` has no live caller. Its only chain is `assertSameAdapterEntry` -> `evaluateDisclosureGate(adapter)` -> never passed by `gates.ts#evaluateDisclosure`; V12 is never collected by `validity-gates.ts#runCollection` or `collectAutomatedValidityEvidence`. So no drift check forces a separate entry. |
| M-11 | Medium | Season leaderboard records are built without provenance (`manifestsToResultRecords`), so `buildLeaderboard`'s one-provenance-identity guard is vacuous on the season path; rules/catalog/scoring drift between manifests is not rejected. |
| L-2 | Low | `compareRunArchives` is a published helper with no production caller. |

## What works

- `detectAdapterDrift`'s six-dimension comparison is correct in isolation and `validateResultProvenance` rejects malformed provenance.
- `buildLeaderboard` does enforce one provenance identity and one season when callers actually supply provenance.

## How to fix

- Wire the adapter comparison where it matters: in `src/farmbench/season/reports.ts#buildSeasonLeaderboard`, build result records with provenance (extend `manifestsToResultRecords` to pass `runConfigIdentity`-derived provenance) so `buildLeaderboard`'s identity guard is non-vacuous, or call `detectAdapterDrift` per pair and refuse `requiresNewEntry`.
- Either collect V12 in `scripts/validity-gates.ts#runCollection` (accept a `v12` section in `normalizeEvidenceBase`, or build one from the season manifest and two transcripts) or delete V12 from `STRICT_RELEASE_GATE_IDS`.
- Remove `compareRunArchives` or call it from a real archive-comparison command.
