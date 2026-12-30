# 07 — Release decision

**Stage question:** trace the recomputed-baseline release gate; does it fail closed on an unverified claim?

## Caller chain

1. **Release workflow** — `scripts/release.ts#RELEASE_COMMANDS` runs `validity:gates -- --collect --base … --baseline committed --out …` (lines 144-157), and stops on the first non-zero exit (`scripts/release.ts:295-303`).
2. **Collect CLI** — `scripts/validity-gates.ts:648-666` parses the file or `'committed'`, calls `evaluateRecomputedBaselineReleaseGate(parsed)`, puts the verdict in the JSON output (`:716-731`), and returns exit 1 when `!baselineGate.pass` (`:734`).
3. **Publication gate** — `src/farmbench/validity/publish-gate.ts:103-111` evaluates the recomputed gate when `--baseline` is passed; `baselineFailed` is ORed into the denial at line 197 and `allowed` includes `!baselineFailed` (line 206); the reason string names the failures (line 225); the verdict is carried on `PublicationGateResult.baseline` (line 265).
4. **Nightly/V11** — when a baseline gate is supplied, `src/farmbench/validity/production-verifiers.ts:155-166` ANDs `baselinePass` into the nightly evidence, so V11 (`src/farmbench/validity/gates.ts:750-765`) cannot pass on the harness's own baseline flag alone.
5. **Self-check** — `scripts/validity-gates.ts:421-445` runs the strict gate when `--baseline` is given and includes `baselineGate?.pass ?? true` in `pass`.

## Does it fail closed?

Yes, at every wired point, and it is **currently red**:

| Condition | Verdict |
|---|---|
| supplied NAV/hash/outcome disagree with a fresh recompute | `pass: false` with mismatch text (probed) |
| heuristic recompute unavailable (`recomputeSurvivalistNav: null`) | `pass: false` (probed) |
| no baseline rows at all | `evaluateBaselineReleaseGate` requires `baselineIds.length > 0` (line 233) → `pass: false` |
| committed seed-1 `null` row no longer reproduces | `pass: false` — release blocked (`scripts/validity-gates.ts:734`) |

## Gaps

1. **Baseline enforcement is opt-in at publication.** `--baseline` is optional in `evaluatePublicationGate`; the release's publication step (`scripts/release.ts:162-173`, `farmbench publish --evidence …`) does **not** pass `--baseline`. A standalone `farmbench publish` therefore returns `allowed: true` with no baseline evaluation. The blocker only exists because the earlier collect step happened to pass `--baseline committed`.
2. **`--self-check` does not evaluate a baseline by default** (`scripts/validity-gates.ts:421`: `options.baseline ? … : undefined`), so the fastest harness run cannot catch a stale fixture.
3. **Horizon ignored** on the CLI path (see 05).
4. V11 only sees the baseline gate when a nightly collection is on; with `collectHarnessEvidence: false` the nightly verifier is null and V11 never fires (by design, V11 is conditional).

## Verdict for this stage

- **Works:** the live release path fails closed on an unverified or stale baseline claim, and the failure string names the driver, seed, supplied and recomputed values.
- **Broken / missing:** the publication gate never requires the baseline evidence; the only enforcement is a single optional flag on the collect step and the self-check. A direct `farmbench publish` can still be `allowed`.
- **Fix:** make `evaluatePublicationGate` default to `--baseline committed` (or require `--baseline` and fail without it, as it already does for `--evidence`), and add `--baseline committed` to the release's `validity-publish` step (`scripts/release.ts:162-173`). Re-pin the stale committed fixture (F1) so the gate can ever pass again.

