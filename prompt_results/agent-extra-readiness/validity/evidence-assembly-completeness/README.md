# Prompt: The evidence-assembly-completeness farmer

Audit report for `prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md`, re-derived from the current tree on 2026-12-30.

Lens: **an evidence bundle is complete only when every section is present and release paths honor that completeness.** Read the non-test `lat.md` docs and `README.md`, then traced the live caller chain and ran fixed-seed probes.

## Verdict

**Implemented and enforced (2027-01-01 re-verification; original audit 2026-12-30 below).** Every finding in `findings-and-fixes.md` was fixed at the root cause and verified by a focused test or probe; see the "Implementation status" section appended to `findings-and-fixes.md` and the "Post-implementation verification" section appended to `verification.md`. `--collect` now accepts `v11`/`v12`/`v13`/`nightly`/`disclosure` through a shared strict-key normalizer, fails fast with named absent sections before the expensive sweeps, the V13 engine exploit probes hold 4/4, V4 requires all six golden-coverage facts, `missingEvidenceSections` names absent conditional gates, `--profile default` has a real mandatory-subset meaning (release CLI stays `strict`), and `get_validity_status` exposes the mandatory vs conditional gate split.

### Original audit verdict (2026-12-30, kept intact)

**Not ready — the assembly helpers fail closed, but the release path cannot produce a publishable bundle and one supplied section is unverified.**

- `buildValidityEvidence` really does omit absent sections (`runtime-probed`), and the publication CLI refuses an incomplete bundle with exit 1.
- However, `scripts/validity-gates.ts --collect` can never return a publishable bundle: V12 (`disclosure`) is never collected, and `--base` rejects `v12`/`nightly`/`disclosure` as unsupported keys (`runtime-probed`, ~18.5 min, exit 1).
- V13 also fails deterministically on a clean tree because the live `engine_financed_purchase` probe buys an already-owned `planter_8row` (`DUPLICATE_EQUIPMENT`), so `collectExecutedCoverageEvidence` reports `engineExploitsComplete: false` / `executed=mismatch`.
- `scripts/release.ts` therefore always stops at the `validity-gates` step and never reaches `validity-publish`. The release step also requires `dist/validity-evidence-input.json`, which has no producer or documented schema.
- A `--base` file can satisfy V4 with `{}` (or any all-true map): `evaluateGolden` passes an empty object with no verifier.
- `missingEvidenceSections` only maps failing results, so it cannot name an absent conditional gate. A bundle where every other gate passes but V12 is absent returned `missing: []` while `publishable: false`.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read in the current tree, with a file/symbol and live-caller chain cited. |
| `runtime-probed` | Executed here with Bun on the fixed-seed script/dispatcher path; observed output quoted. |
| `not-observed` | Explicitly not run (say why). |

No provider/model was invoked, and no `src/`, tests, catalogs, config or `lat.md/` file was modified. The `probes/` directory contains only the raw probe artifacts created for this report.

## Report contents

- [verification.md](verification.md) — anchor inventory, probe log and observed outputs
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and symbol-level fixes
- [01-orientation.md](01-orientation.md)
- [02-assemble.md](02-assemble.md)
- [03-automated-collection.md](03-automated-collection.md)
- [04-completeness-check.md](04-completeness-check.md)
- [05-missing-section-report.md](05-missing-section-report.md)
- [06-partial-probe.md](06-partial-probe.md)
- [07-release-wiring.md](07-release-wiring.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Fixed-seed / script probes executed

| Probe | Observed |
|---|---|
| `get_validity_status` on seed `1` through the dispatcher | `OK`; `gateIds` and `strictGateIds` are identical 13-id arrays; no mandatory subset field; only evidence-named tool |
| `buildValidityEvidence({ outcomes: [...] })` | keys `["v2"]` — absent sections omitted |
| `validityEvidenceComplete(partial)` | `false`; `missingEvidenceSections` names 11 failing gates |
| `collectAutomatedValidityEvidence({})` | keys `["v6","v7","v9","v13","catalogProvenance"]` |
| `collectAutomatedValidityEvidence({ collectDeterministicChecks: false })` | keys `["catalogProvenance"]` — V6/V7/V9/V13 absent, fail closed |
| `bun scripts/validity-gates.ts --collect --base probes/base-empty.json --out probes/collect-empty.out.json` | exit `1`; `publishable:false`; evidence keys `v6,v7,v9,v13,catalogProvenance`; V6/V7/V9/V11 pass; V13 `executed=mismatch`; `missing` = `["V1","V2","V3","V4","V5","V8","V13"]`; 18m32s |
| `bun src/farmbench/cli.ts publish --evidence probes/evidence-from-collect-empty.json` | exit `1`; `allowed:false`; `evidenceComplete:false`; `reason: gates failed: V1,V2,V3,V4,V5,V8,V13,V10,V11` |
| `bun scripts/validity-gates.ts --collect --base probes/base-v12.json` | `Unable to read base validity evidence: unsupported key in --base evidence: v12`; exit `1` |
| forged V7 (`strategies:4`) through production verifiers | V7 `pass:false`, `recomputed=mismatch`; live `{strategies:23,seeds:4}` |
| `--base` V4 `{}` or `{anythingAtAll:true}` | V4 `pass:true`, evidence claims full golden coverage |
| Near-complete bundle with V12 absent | 12/13 gates pass; `publishable:false`, `missingEvidenceSections: []`, `validityEvidenceComplete:false` |

## Method notes

- The 365-day season itself has no in-season evidence-assembly tool; the loop under test is the validity/ops path (`scripts/validity-gates.ts` and `farmbench publish`) plus the read-only `get_validity_status` agent tool.
- A full `runReleaseWorkflow` was **not** executed (`not-observed`): the working tree is intentionally dirty with this report, and the workflow would be stopped at the missing `dist/validity-evidence-input.json` and the deterministic V13/V12 failures documented here.
- The suspected `--base` substitution seam for V7 was probed and is guarded by the independent live verifier (see finding F8); it is recorded as a closed seam, not a defect.
