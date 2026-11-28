# Findings and fixes — scoring-policy hash and seed disclosure

**Verdict:** PARTIAL — 5 open findings (1 High, 3 Medium, 1 Low); 4 stale findings resolved/partially resolved.

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (`/tmp/opencode/fb023/`); **[A]** = committed/generated artifact. No source was modified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Publication writes pass no seed list; note-value seed leak passes [R] |
| F2 | Medium | Sealed records never checked against current policy [R] |
| F3 | Medium | Disclosure/parity helpers unreachable (empty parity now fails) [S]/[R] |
| F4 | Medium | `scoreFarmRun` does not stamp policy identity [S] |
| F5 | Low | Unchecked sealed→v1 cast helper [S] |

---

## F1 — High: Publication writes pass no seed list; seed-as-value under a benign key is accepted

**File/symbol:** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed:669-685 (default `seeds: readonly string[] = []`)`.

**Live-caller chain / probe:** Callers: `season/reports.ts#writeSeasonReport:296` and `runner/results.ts#writeLeaderboard` pass no seeds; `validity/disclosure.ts:51` passes `[input.seed]` but has no production caller.

**Evidence ([R] runtime-probed):** Probe: `{note:'seed s3cr3t-seed-42'}` with default list → no throw; with explicit list → throws 'public artifact discloses 1 operator seed(s)'; `{seed:'abc'}` → throws on private key.

**Impact:** Seed placed in a note/description field of a published leaderboard/report is not rejected.

**Fix:** Read committed seeds from the season manifest and pass them to both publication writes; add a probe-backed test.

## F2 — Medium: Sealed scoring identity is never compared to the current policy

**File/symbol:** `src/farmbench/runner/results.ts#verifySealedRunResultRecord:594-635; engine/scoring.ts#SCORING_POLICY_HASH:839-849`.

**Live-caller chain / probe:** Sole live stamp: `season/attempt.ts:348`; `ValidityVerifiers` (gates.ts:93-101) has no scoring hook.

**Evidence ([R] runtime-probed):** Probe: record resealed under `scoringHash:'farmbench-scoring-v2-old'` with a recomputed fingerprint verified successfully.

**Impact:** An old-policy result can still verify and publish after a rules change.

**Fix:** Require expected `SCORING_POLICY_HASH` in verification and fail closed on mismatch; wire into publish-gate and runCollection.

## F3 — Medium: Seed-disclosure and prompt-parity helpers have no production caller

**File/symbol:** `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38, #promptParityGate:89`.

**Live-caller chain / probe:** Caller grep: tests and barrels only; `production-verifiers.ts:58` calls `verifySeasonSeed` directly; `publish-gate.ts` uses neither.

**Evidence ([S] source-verified):** `promptParityGate([],[])` now returns `pass:false` (compared:0) — the empty-parity hole is fixed — but no gate invokes it ([R], `probe.json`).

**Impact:** Commitment/parity evidence never reaches a publish/no-publish decision.

**Fix:** Invoke both helpers in `evaluatePublicationGate` when a season seed, commitment and two transcripts are supplied; treat missing inputs as fail-closed.

## F4 — Medium: scoreFarmRun output is not stamped with policy identity

**File/symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun:968-1018; #navCore:1018`.

**Live-caller chain / probe:** Seven production callers use `scoreFarmRun`; only `season/attempt.ts:348` stamps `scoringHash`, one layer above the breakdown.

**Evidence ([S] source-verified):** The score breakdown returned by the authoritative scorer carries no `scoringHash` field ([S]).

**Impact:** Non-season scorings (bench, drivers, replay) produce unidentifiable scores.

**Fix:** Add `scoringHash` to `FarmScoreBreakdown` and assert equality with the attempt stamp.

## F5 — Low: Sealed→v1 view remains an unchecked cast

**File/symbol:** `src/farmbench/runner/results.ts#asRunResultRecordView:435-439`.

**Live-caller chain / probe:** Guarded caller: `validateRunResultRecord:441-448` calls `verifySealedRunResultRecord` first; direct cast use is not blocked by the type system.

**Evidence ([S] source-verified):** A caller importing the cast directly can bypass verification ([S]).

**Impact:** Weakens the audited boundary if a future module imports the helper.

**Fix:** Make it module-private and require a verified record token.

---

## Resolved since the earlier audit (now fixed — not open findings)

The following stale claims were re-verified and are **fixed in current source**. They are recorded here so a reader does not re-report them, and so the evidence for the fix is auditable:

- **Stale F1 — 'public-artifact seed scan has no seed list in both publication paths' (full claim)** — Partial fix: `stripPrivateArtifactFields` + key check now reject `seed`/`apiKey`-style keys even with no seed list ([R]); benign-key value leak still open as F1. ([S] source-verified)
- **Stale F2 — 'sealed scoring identity never checked against current policy' (full claim)** — Partial fix: `SCORING_POLICY_HASH` now demonstrably covers both haircut tables + version + basis/quality constants ([S]) and fingerprint tampering is detected ([R]); current-policy comparison still missing (F2). ([S] source-verified)
- **Stale F3 — 'promptParityGate empty comparison passes'** — `promptParityGate` now requires `parity.compared > 0` and returns `pass:false` for empty input ([R], `probe.json`). Reachability gap remains F3. ([R] runtime-probed)
- **Stale F4 — 'hash does not include both haircut tables'** — Source shows `forcedHaircuts` and `holdingHaircuts` both inside the canonical hash ([S]). ([S] source-verified)
