# Release-publication-seam farmer — readiness audit index

Scope: **a season report cannot be published without V1–V9 and with thin dominance evidence.** Persona: an agent running a fixed `--seed 1` season, writing its report, then attempting publication with failing gates and default thin dominance evidence. Verdict: **BROKEN — the suspected seam is real: reports never call `validityReleaseReport`, and the one release step that does is permanently failing.**

Evidence legend: **[S]** source-verified; **[R]** runtime-probed (`/tmp/opencode/fb023/{selfcheck.json,collect.json,probe.out}`). No source edited, no report hand-authored to pass.

## Probe results (runtime-probed)

| Probe | Command / call | Observed |
|---|---|---|
| Self-check via release step | `bun run validity:gates -- --self-check --baseline committed` | exit **1**; `release.publishable:false`; missing V1,V2,V3,V4,V5,V8; `baselineGate.pass:false` |
| Plain self-check | `bun run validity:gates -- --self-check` | exit **1**; same missing set |
| Collect | `bun run validity:gates -- --collect --baseline committed` | exit **1**; `publishable:false` |
| Dominance default | `collectSeasonEvidence` signature | `dominanceSeeds = 2`; `collectDominanceEvidence(2)` → `seeds:2` (V7 needs ≥4) |
| Report write | `writeSeasonReport` source | only `assertPublicArtifactDisclosesNoSeed` then `writeFileAtomic` — no gate call |
| Report shape | `SeasonReport` interface | no validity/gate field |
| Release commands | `RELEASE_COMMANDS` | validity step present (`--self-check --baseline committed`), no report step, no `--nightly` |

## Stage documents

1. [Orientation](01-orientation.md) — command surface and publication preconditions.
2. [Command exposure](02-command-exposure.md) — `RELEASE_COMMANDS` routing.
3. [Report build](03-report-build.md) — rankable-only leaderboard consumption.
4. [Evidence collection](04-evidence-collection.md) — V1–V9 status and dominance seeds.
5. [Report write](05-report-write.md) — gates recorded or prose only.
6. [Gate call check](06-gate-call-check.md) — `validityReleaseReport` callers.
7. [Dominance-seed probe](07-dominance-seed-probe.md) — default 2 vs V7 minimum 4.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observable publication block.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical [S]** — `writeSeasonReport` writes the report after only a seed-hygiene assertion; it never calls `validityReleaseReport` and the report carries no V1–V9 status.
2. **Critical [S/R]** — `collectSeasonEvidence` defaults to `dominanceSeeds = 2`, below V7's minimum of 4, and has no production caller; even if wired it would fail V7.
3. **High [R]** — the release workflow's sole validity step (`--self-check --baseline committed`) always exits 1 (V1–V5/V8 missing + stale baseline), so `runReleaseWorkflow` cannot complete.

## Documentation grounding

Read all non-test `lat.md/*.md` plus root `README.md`. Anchors: `lat.md/season-workflows.md#Reports:41-47`, `lat.md/scripts-and-tooling.md#Calibration and release:31-39`, `lat.md/validity.md#Publication gates:7-11`, `lat.md/design-decisions#Evidence over claims:51-57`, `lat.md/scoring.md#Rankability and validity gates:43-49`.
