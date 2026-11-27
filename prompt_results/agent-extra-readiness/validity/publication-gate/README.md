# Publication-gate farmer — readiness audit index

Scope: one narrow systems lens — **do the V1–V9 validity gates actually gate publication?** The audit runs a fixed `--seed 1` season, assembles evidence through the public tool surface, invokes the release tooling, and deliberately omits/nulls independent verifier results to see whether publication is blocked. It does not audit broad farm profitability, nutrient trees, marketing, or livestock.

## Probe setup

All observed results below were produced by running the repository through its public tool surface with `bun` (the project declares Bun ≥ 1.3.14). Because the workspace mount intermittently returns `EIO`, the runnable tree was mirrored to a stable overlay path and verified file-for-file against the live sources (identical `gates.ts`, `evidence.ts`, `dispatcher.ts`, `validity-gates.ts`, `release.ts`). No report value was hand-authored: the JSON outputs are from actual command/probe runs.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Gate self-check | `bun run validity:gates -- --self-check` | `pass: true`, `release.publishable: false`; evidence sections only `v6,v7,v9` |
| Evidence collection | `bun run validity:gates -- --collect` | exit 1; `missing: V1,V2,V3,V4,V5,V8` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 ticks, `navCents: 21175513`, terminal hash `718082a3…` |
| Fixed-seed scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 1, `scripted egg sale failed: RESIDUE_REJECTED` (adjacent finding) |
| Dispatcher persona probe | `probe-publication-gate.ts` (createRun → createSession → invokeTool `get_observation` → endPhase ×1460 → gate calls) | `publishable: true` with wholly self-attested V1/V3 hashes; all 9 gate ids exercised |
| CLI publication attempt | `bun run validity:gates <assembled-evidence.json>` | **exit 0**, `publishable: true`, `V1:true`, `V3:true` with no verifier |
| Null-verifier contrast | `evaluateValidityGates(evidence, {recomputeCommittedSeedSetHash:()=>null, verifyArchive:()=>null})` | `V1:false`, `V3:false` |
| Release tooling | `bun run scripts/release.ts` / `release-check.ts` | workflow steps contain no validity gate; release-check only asserts the script name exists |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about V1–V9 and verifier requirements.
2. [Evidence assembly](02-evidence-assembly.md) — what a `--seed 1` season produces vs what is supplied by hand.
3. [Verifier wiring](03-verifier-wiring.md) — construction and injection of independent verifiers.
4. [Gate evaluation](04-gate-evaluation.md) — all nine ids, evaluation paths, and verifier branches.
5. [Fail-closed probe](05-fail-closed-probe.md) — omitted vs null vs real verifier results.
6. [Release report](06-release-report.md) — aggregate decision and where it is (not) consumed.
7. [Publication attempt](07-publication-attempt.md) — publishing with a missing verifier through the public surface.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `validityReleaseReport` evaluates with `verifiers = {}`; self-attested V1/V3 hashes publish (CLI exit 0).
2. **Critical** — the release workflow never runs V1–V9 and no publish command exists; nothing withholds an artifact.
3. **High** — a missing verifier result fails *open* by default; the test suite codifies that behavior, contradicting `lat.md/validity.md#Independent verifiers`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/validity.md#Publication gates`, `lat.md/validity.md#Independent verifiers`, `lat.md/validity-evidence.md#Baselines`, `lat.md/validity-evidence.md#Automated evidence assembly`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/scripts-and-tooling.md#Calibration and release`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`.
