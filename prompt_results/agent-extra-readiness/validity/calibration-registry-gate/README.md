# Calibration-registry-gate farmer — readiness audit index

Scope: one narrow systems lens — **do registry claims and band acceptance agree on release status, and is that agreement live, observable and correct through the public tool surface across a fixed `--seed 1` season?** The audit runs the fixed-seed season, builds the registry report from catalog claims and the band report independently from the acceptance gate, compares their verdicts under the shipped (conflicting) artifacts, and probes the skip and override paths. It does not audit broad farm profitability, nutrient trees, marketing, or livestock.

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface with Bun (the project declares Bun ≥ 1.3.14). The workspace mount intermittently returns `EIO`, so the runnable tree was mirrored to a stable overlay path and verified byte-for-byte against the live sources for every file cited here (`calibration-registry.ts` 252 lines / md5 `6b2e527c…`, `calibration-report.ts` 1234 lines / md5 `ea6bc2a7…`, `validity/calibration.ts`, `validity/gates.ts`, `validity/evidence.ts`, `release.ts`). No report value was hand-authored.

Probes actually executed:

| Probe | Command / surface | Observed |
|---|---|---|
| Clock smoke | `bun src/farmbench/cli.ts smoke --seed 1` | `phasesAdvanced: 4`, terminal `day: 2`, stateHash `e4f7b0d0…` |
| Fixed-seed no-op year | `bun src/farmbench/cli.ts run --seed 1` | `steps: 1460`, `navCents: 21175513`, `finalHash: 718082a3…` |
| Fixed-seed scripted year | `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` | exit 1, `scripted egg sale failed: RESIDUE_REJECTED` (adjacent finding) |
| Combined release (report only) | `bun scripts/calibration-report.ts --report-only` | `status: blocked`, `gate.ok: false`, **497 blockers** |
| Combined release (gate) | `bun scripts/calibration-report.ts` | **exit 1**, same 497 blockers |
| Registry-vs-band conflict | `.calib-probe.ts` | registry: 310 claims, `blocked`, `publishable: false`; band: 88 bands, 84 pass + 4 waived, `ok: true`; V8 gate `pass: true` on band-only evidence |
| Provisional override | `bun scripts/calibration-report.ts --accept-provisional` | **exit 0**, `status: provisional-accepted`, displayed `blockerCount: 0` while embedded report still `blocked` with 497 blockers |
| Skip probe | `.calib-probe.ts` | `buildCalibrationReport([])` → `verified`/publishable; `calibrationReleaseGate([])` → ok; `calibrationAcceptanceGate([])` → ok; bands-with-no-observations → blocked |
| Dispatcher observation | `.dispatch-probe.ts` (`createRun` → `createSession` → `invokeTool('get_observation')` with `seed: '1'`) | `observationEnvelopeOk: true`; 403 registered tools, **no calibration-release tool**; observation contains **no calibration/registry/release field** |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about both release paths and their inputs.
2. [Claim inventory](02-claim-inventory.md) — what a `--seed 1` run actually contributes to registry claims.
3. [Registry report](03-registry-report.md) — building the claim-based verdict and who consumes it.
4. [Band report](04-band-report.md) — the independent band-acceptance verdict and its evidence.
5. [Agreement check](05-agreement-check.md) — comparing the two verdicts under the shipped conflict.
6. [Skip probe](06-skip-probe.md) — omitting each path's artifact in turn.
7. [Release attempt](07-release-attempt.md) — `buildCalibrationRelease` under conflict and the `--accept-provisional` override.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a fixed-seed 365-day year proves about agreement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — V8 publication passes on band-only evidence while the registry path blocks with 497 blockers; the two release verdicts are never reconciled.
2. **Critical** — `--accept-provisional` publishes a report that is still `blocked`/`publishable: false` in the same artifact; the override is unscoped and the top-level blocker list is emptied.
3. **High** — both published gate helpers pass vacuously on empty input, so omitting the artifact publishes.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/engine-support.md#Rules and calibration`, `lat.md/validity.md#Calibration and performance`, `lat.md/validity-evidence.md#Automated evidence assembly`, `lat.md/scripts-and-tooling.md#Calibration and release`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`.
