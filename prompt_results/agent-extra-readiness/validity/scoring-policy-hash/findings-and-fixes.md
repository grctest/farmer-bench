# Findings and fixes — scoring-policy hash and seed disclosure

Severity order: Critical → High → Medium → Low. **[S]** source-verified; **[R]** runtime-probed (`/tmp/opencode/fb023/probe.out`). No source edited, no constant value changed.

---

## F1 — High: public-artifact seed scan has no seed list in both publication paths [S/R]

**File/symbol:** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed:668-684` — `seeds: readonly string[] = []` (`:670`); only `seeds.filter(...)` at `:673-676` detects seed values. Live callers: `results.ts#writeLeaderboard:1246` (no seeds), `src/farmbench/season/reports.ts#writeSeasonReport:296` (no seeds), `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:51` (passes `[input.seed]`).

**Probe [R]:** `{note:'seed s3cr3t-seed-42'}` with default seeds → **no throw**; with explicit `['s3cr3t-seed-42']` → throws `public artifact discloses 1 operator seed(s)`.

**Impact:** `lat.md/provenance-integrity.md:31` promises seed hygiene, but a seed placed under a non-forbidden key in a published leaderboard or season report is not rejected.

**Fix:** read the committed seed set from the season manifest and pass it to both publication writes; add a probe-backed test for a seed in a `note` value.

---

## F2 — Medium: sealed scoring identity is never checked against the current policy [S]

**File/symbol:** `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH:839-849` → only live consumer `src/farmbench/season/attempt.ts:25,351` (`scoringHash`). `src/farmbench/runner/results.ts#ResultProvenanceSchema:182` types it as any non-empty string; `#verifySealedRunResultRecord:593-634` checks fingerprint self-consistency only.

**Probe [R]:** `hashRecomputeMatches:true` proves both tables are bound; tampering `scoringHash` without updating the fingerprint throws, but a record sealed under an older policy keeps a valid fingerprint.

**Fix:** add `assertCurrentScoringPolicy` to `publish-gate.ts#evaluatePublicationGate:26` and `scripts/validity-gates.ts#runCollection`, comparing to the live constant.

---

## F3 — Medium: disclosure and parity helpers have no production caller [S/R]

**File/symbol:** `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38` and `#promptParityGate:89`; caller grep found only `tests/unit/validity/scoring-validity.test.ts:302-317` and the barrel. `src/farmbench/cli.ts:214-225` calls `evaluatePublicationGate`, which does not use either helper.

**Probe [R]:** `promptParityGate([],[])` → `parity.compared:0`, `pass:true`.

**Fix:** invoke `assertSeedDisclosure` in `evaluatePublicationGate` when a season seed and public artifacts are supplied; make `promptParityGate` fail when `compared === 0`.

---

## F4 — Medium: `scoreFarmRun` output is not stamped with the policy identity [S]

**File/symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun:968` and `#navCore` at `:1018` never reference `SCORING_POLICY_HASH`; the stamp happens in `src/farmbench/season/attempt.ts:351`, one layer above.

**Fix:** include `scoringHash` in `FarmScoreBreakdown` and have attempt settlement assert equality with its own stamp.

---

## F5 — Low: `asRunResultRecordView` is an unchecked cast [S]

**File/symbol:** `src/farmbench/runner/results.ts#asRunResultRecordView:434-438`; only guarded caller is `validateRunResultRecord:441-448`. A caller using the cast directly bypasses verification.

**Fix:** make it module-private and require a verified record token.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Publication writes pass no seed list; seed-as-value passes [S/R] |
| F2 | Medium | No current-policy check on sealed records [S] |
| F3 | Medium | `assertSeedDisclosure`/`promptParityGate` unreachable; empty parity passes [S/R] |
| F4 | Medium | `scoreFarmRun` does not stamp policy identity [S] |
| F5 | Low | Unchecked v2→v1 cast helper [S] |
