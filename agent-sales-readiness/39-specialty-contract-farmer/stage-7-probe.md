# Stage 7 — Probe

The persona asks for a fixed-seed `--seed 1` run that sells with missing documents and forged marks and expects rejection naming the enabling tool. One dispatcher/driver probe was attempted exactly once; it did not reach any specialty call. The observed failure is recorded here verbatim rather than reconstructed, and all mechanic claims in this folder come from source-verified caller chains and the committed artifact instead.

## What works

- The intended probe surface exists and is provider-free: `README.md:5,43-48` documents `bun run farmbench run --driver scripted_farm_year --seed 1` as a deterministic regression driver, and `src/farmbench/validity/engine-exploits.ts:125-140` already exercises `settle_specialty_contract` through `createRun` → `createSession` → `invokeTool` with a hostile caller price.
- The available bun binary was used without any live model provider (`/workspace/.tools/bun`; `node_modules/.bin/bun` is a symlink to `../bun/bin/bun.exe`). The command was `cd /workspace/farmer-bench && /workspace/.tools/bun run src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`.

## What is broken or missing for an AI agent

- **Observed outcome (single attempt, 2026-11-22):** stdout was exactly:
  - `{"timestamp":"2026-11-22T14:25:54.739Z","level":"info","message":"run started","tool":"scripted_farm_year"}`
  - `Canonical JSON does not allow values of type undefined`
  No score, NAV, lot count, specialty response or rejection envelope was emitted. The error text matches `src/farmbench/core/canonical.ts:89-92`, reached when canonical hashing encounters an `undefined` value. This makes the seed-1 driver not reproducible in this environment (F-11).
- The brief predicted a different environment failure — `EIO reading ".../src/farmbench/core/rng.ts"` and intermittent 9p `Input/output error`. That exact error did **not** occur in this attempt; recording it as the observed result would be fabrication. Both limitations have the same audit consequence: no runtime confirmation of the missing-document/forged-mark rejection.
- Because the probe never reached a specialty tool, the following remain **source-verified only**: `MISSING_DOCUMENT` with `enablingTool: 'file_specialty_document'` (`markets-specialty.ts:659-675`), `UNKNOWN_CONTRACT` → `sign_specialty_contract` (`:648-657`), `PLANTING_BLOCKED` (`:545-581`), and the forged-`passedSpec` mint on the unbound path (`:703-712,787-820`). Unit tests assert those branches (`tests/unit/engine/ip-identity-state-gates.test.ts:232-310`), but a seeded end-to-end observation is absent.
- `src/farmbench/runner/scripted.ts` contains no specialty tool call, so even a successful scripted year would not have exercised the persona's loop; a specialty scenario/driver does not exist (F-13).

## How to fix

- Diagnose the `undefined` value reaching `canonicalHash` on the seed-1 scripted run (add the offending object path to the error at `canonical.ts:89-92`) and add a regression that the seed-1 driver emits a final hash/NAV.
- Once runtime is reproducible, add a fixed-seed specialty scenario that (a) calls `settle_specialty_contract` with a signed contract but a missing document and asserts `MISSING_DOCUMENT`/`file_specialty_document`, (b) calls it with forged `passedSpec: true`/`ipPremiumCentsPerBu` and no contract and asserts premium is **not** paid, and (c) asserts a conforming bound sale's `payableCents` lands in cash and terminal NAV.
- Re-run the probe on a stable filesystem and record the actual result; do not promote the unit-test expectations in this document to observed facts.

## Evidence

Observed command output quoted above; `src/farmbench/cli.ts` entry point per `package.json` script `farmbench`; `canonical.ts:89-92`; `README.md:5,43-48`; `engine-exploits.ts:125-140`; `scripted.ts` (no specialty references); `docs/reference/scripted-year-baseline.json:9-24` (committed artifact used instead). Wiki links: [[lat.md/runner-scripts#Scripted farm driver]], [[lat.md/validity-evidence#Baselines]], [[lat.md/provenance-integrity#Provenance and integrity#Canonical hashing]]. No live model provider was used.
