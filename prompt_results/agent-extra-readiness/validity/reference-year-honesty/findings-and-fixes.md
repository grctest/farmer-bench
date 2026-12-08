# Findings and fixes - reference-year honesty

Ranked Critical / High / Medium / Low. No Critical or High findings. Evidence classes as labelled. No dispatcher probe was authorized.

## Positive result (not a finding)

The suspected seam "the check compares only the recorded `profitable` boolean" is **not confirmed**. `scripts/check-reference-year.ts:211-228` compares `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots`, and `186-210` compares `finalHash`, `profitable`, `outcome`. Numeric drift fails the check.

Re-verified: `scripts/check-reference-year.ts:186-229` (source-verified).

## F-03-01 - Committed artifact is parsed without validation

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `scripts/reference-year-common.ts#readReferenceArtifact` (`reference-year-common.ts:62-67`).
- **Why:** it returns `JSON.parse(...) as Record<string, unknown>`. No schema or field-type validation; consumers use `as` casts and ad-hoc `Array.isArray` checks. A truncated or hand-edited artifact can reach arithmetic comparisons with `undefined` and produce confusing drift rather than a clear "artifact malformed" error.
- **Exact fix:** validate the artifact shape after parsing (kind, schemaVersion, years, seeds equals `REFERENCE_SEEDS`, attempts array with numeric NAV/profit/lots and string hash/outcome) and throw a typed error naming the bad field.
- **Positive regression:** a valid committed artifact loads unchanged.
- **Negative regression:** an artifact with `profitCents: "x"` must fail at read time with a field-specific error.
- **Re-verified:** `scripts/reference-year-common.ts:62-67` is unchanged, and `scripts/check-reference-year.ts:142-153` still validates only `kind`, `years` and that `attempts` is an array of the right length (source-verified).

## F-03-02 - V5 reference policy evidence is self-attested and disconnected from the reference year

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (`gates.ts:138-142`), `#evaluateReference` (`gates.ts:841-854`), `#ValidityVerifiers` (`gates.ts:100-125`).
- **Why:** V5 trusts a caller-supplied `{ticks, navCents, viable}` object. It checks the clock-derived horizon (1,460 ticks), finite NAV and `viable`, but never runs the reference year or reads `docs/reference/scripted-year-baseline.json`. There is no `verifyReference` hook. A hand-authored object passes even if the committed reference artifact is missing or drifted.
- **Exact fix:** add a `verifyReference` verifier that recomputes the reference policy (or reads the committed artifact via `readReferenceArtifact` and checks NAV/ticks), and require it on the publication path.
- **Positive regression:** V5 passes only when the recomputed reference matches.
- **Negative regression:** a claimed NAV that disagrees with the reference run fails V5.
- **Re-verified:** `src/farmbench/validity/gates.ts:100-125` still has no `verifyReference` hook, and `evaluateReference` at `:841-854` still checks only `ticks === REFERENCE_TICKS`, finite NAV and `viable` (source-verified).
- **Improved fix:** prefer reading the committed artifact over re-running the season inside V5: `createProductionVerifiers` should supply `verifyReference` that (a) reads the committed artifact, (b) checks `attempts` NAVs/lots/hashes against a fresh `computeReferenceAttempts` only when a reference check is requested, and (c) compares the caller's `ReferencePolicyEvidence.navCents` with the seed-1 committed terminal NAV and `ticks` with `REFERENCE_TICKS` (`gates.ts:16-18`). A full in-gate rerun is 3 x 365-day dispatcher runs plus 120 lens counterfactuals and would make every release pay the reference cost twice; it also overlaps F-03-03, so implement one recorded reference status consumed by V5 rather than two independent recomputations. Regression scenarios: matching committed NAV passes; a one-cent NAV edit fails; a missing artifact fails closed.

## F-03-03 - Drift verdict is a release step, not a validity/publication input

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `scripts/release.ts#RELEASE_COMMANDS` (`release.ts:183`), `#writeReleaseJson` (`release.ts:451-523`), `scripts/validity-gates.ts` (`main`, `runCollection`).
- **Why:** `reference:check` is one command in the release sequence, so a nonzero exit blocks `runReleaseWorkflow`. But the verdict does not appear in the validity collection, in `dist/release.json`'s `validity` block (`release.ts:497-506`), or in `farmbench publish`. A direct publication through the CLI is therefore unaffected by reference-year drift, and reviewers of `release.json` cannot see the verdict.
- **Exact fix:** capture the reference-check result and record it in `dist/release.json` (and optionally as a V5 verifier input), so the drift verdict is a first-class gating status rather than console output.
- **Positive regression:** `release.json` contains `referenceYear: { pass: true }` on success.
- **Negative regression:** drift makes both the step and the recorded status fail.
- **Re-verified:** `scripts/release.ts:183` still lists `reference-check` as a release command, `:497-506` still omits it from the `validity` block, and `src/farmbench/cli.ts:273-306` still routes `farmbench publish` to `evaluatePublicationGate` with no reference-year input (source-verified).
- **Note:** `reference-check` runs after `validity-publish` in `RELEASE_COMMANDS` (`release.ts:158-183`), so the publish decision is printed before the reference check executes; only the final `release.json` write is ordered after it.

## F-03-04 - `PUBLISHED_PROFITABILITY_FLOOR_CENTS` is not a profitability floor

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` (`check-reference-year.ts:25-26`), used at `160-175`.
- **Why:** it is 1 cent and only enforces consistency between the `profitable` boolean and the profit sign. The name suggests the check rejects unprofitable years, which it deliberately does not. Documented at `lat.md/validity-evidence.md:11`, but the identifier is misleading.
- **Exact fix:** rename to `PROFITABILITY_FLAG_CONSISTENCY_CENTS` (or add a doc comment at the declaration).
- **Positive regression:** unchanged behavior.
- **Negative regression:** a `profitable: true` with 0 cents still fails.
- **Re-verified:** `scripts/check-reference-year.ts:26` still declares the 1-cent constant and `:160-175` still uses it only for flag/sign consistency; `docs/reference/scripted-year-baseline.json` records all three seeds as `"profitable": false` (source-verified / committed-artifact).

## F-03-05 - Prose drift check couples the verifier to exact formatted text

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scripts/check-reference-year.ts` (`profitText`, `proseSources`, `232-257`).
- **Why:** the full check fails if `README.md` or `lat.md/validity-evidence.md` does not contain the exact formatted profit line `seeds 1–3: ... cents`. A harmless docs rewording fails reference verification for a non-economic reason, and the check skips it in partial mode.
- **Exact fix:** match on a stable marker or parse the number independently, and report prose drift as a separate non-gating warning.
- **Positive regression:** current docs pass.
- **Negative regression:** an actually stale profit number is still detected.
- **Re-verified:** `scripts/check-reference-year.ts:232-257` still requires the exact formatted strings, and `:248` still skips the prose check in partial mode (source-verified).

## New findings (enhancement pass)

## NEW-01 - Low - Partial check derives its horizon from the artifact it is checking

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scripts/check-reference-year.ts:115-119` (`boundedReferenceAttempts(seedLimit, Number(artifact['years']))`), `:52-77`; horizon source `scripts/reference-year-common.ts:16-19`.
- **Why:** in `--seeds N` partial mode the recomputation horizon is read from the untrusted committed artifact instead of the shared generator horizon (`referenceYears()` returns 1). A hand-edited artifact with `years: 2` makes the partial check run two years and compare them against the same tampered artifact, so the `years` comparison becomes self-referential. Full mode (`computeReferenceAttempts`) is unaffected because it calls `referenceYears()` itself. Partial mode is explicitly labelled "not full verification" (`:112`), but its one numeric comparison is weaker than the label implies.
- **Exact fix:** export the horizon (or a `REFERENCE_YEARS` constant) from `reference-year-common.ts` and pass it to `boundedReferenceAttempts`; keep reading `artifact['years']` only for the drift comparison, never as a run input.
- **Positive regression:** `--seeds 1` against the valid committed artifact still passes.
- **Negative regression:** an artifact with `years: 2` and matching two-year attempt numbers fails the `years` check in partial mode because the recomputed horizon stays 1.

## Enhancement pass summary

| ID | Original severity | Disposition | Current evidence |
|---|---|---|---|
| F-03-01 | Medium | Confirmed | `reference-year-common.ts:62-67`; `check-reference-year.ts:142-153` |
| F-03-02 | Medium | Confirmed | `gates.ts:100-125`, `:138-142`, `:841-854` |
| F-03-03 | Medium | Confirmed | `release.ts:183`, `:497-506`; `cli.ts:273-306` |
| F-03-04 | Low | Confirmed | `check-reference-year.ts:26`, `:160-175` |
| F-03-05 | Low | Confirmed | `check-reference-year.ts:232-257` |
| NEW-01 | - | New (Low) | `check-reference-year.ts:115-119`; `reference-year-common.ts:16-19` |

Counts: 5 confirmed, 0 corrected, 0 invalidated, 0 superseded, 0 needs-runtime, 1 new.

Fix assessment: F-03-01, F-03-03, F-03-04 and F-03-05 are valid as written. F-03-02 needs improvement (see the `Improved fix:` line): a full in-gate reference rerun duplicates F-03-03's cost and status; read the committed artifact and let one recorded reference status feed V5.
