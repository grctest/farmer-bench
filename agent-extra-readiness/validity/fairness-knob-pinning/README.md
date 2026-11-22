# Fairness-knob-pinning farmer — readiness audit index

Scope: one narrow systems lens — **does fairness evidence actually pin every knob that changes what a model sees?** The audit plays a fixed `--seed 1` season through the public tool surface, inventories observation-changing knobs, tries to publish with one fairness evidence section deliberately missing, and checks whether the record is derived from a live run or merely advisory. It does not audit broad profitability, farmer home life, succession, nutrient tech trees, marketing, or livestock economics except where a fairness knob changes them.

## Probe setup

All observed results were produced by actually running the repository through its public tool surface with Bun (the project declares Bun ≥ 1.3.14; the available binary reports 1.4.4). The workspace mount intermittently returns `EIO`, so the runnable tree was mirrored to a stable disk-backed path (`/var/tmp/fkaudit`) and the audit-critical files were verified byte-for-byte against the live sources (SHA-256 prefixes matched for `gates.ts` `2555e28b810f7afc`, `disclosure.ts` `58fc5f12e3b76922`, `evidence.ts` `41bfb148847fbc3a`, `scripts/validity-gates.ts` `1636716ad55edda7`, `dispatcher.ts` `962b7b18dbb7acfe`). No result below was invented.

Probes actually executed:

| Probe | Command / harness | Observed result |
|---|---|---|
| CLI surface | `bun src/farmbench/cli.ts --help` | exposes `--observability`, `--perturbation`, `--ruleset`, `--cellM`, `--livestock-detail`, `--seed` |
| Smoke | `bun src/farmbench/cli.ts smoke --seed 1` | `phasesAdvanced: 4`, `stateHash: e4f7b0d0af969c…` |
| No-op year | `bun src/farmbench/cli.ts run --seed 1` | `steps: 1460`, `finalHash: 718082a31150592…`, `navCents: 21175513` |
| Scripted year | `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` | `ticks: 1460`, `finalHash: d10cbf01e06407c…`, `navCents: 18909506`; score object has **no fairness section** |
| Full evidence publish | `bun scripts/validity-gates.ts evidence-full.json --pretty` | `publishable: true`, all V1–V9 `pass: true`, **exit 0** |
| Missing-section probe | `bun scripts/validity-gates.ts evidence-no-v1.json --pretty` | `publishable: false`, `V1.pass: false`, `evidence: "required evidence was not supplied"`, **exit 1**; V2–V9 still true |
| Gate/barrel probe | `bun fairness-probe.ts` (imports `public/ops-validity.ts`, `createRun` → `createSession` → `invokeTool`) | dropping **each** of v1…v9 individually yields `publishable=false`; all-null knobs → `V1.pass=true`; `assertFairnessSettings` with null knobs → `NO_THROW`; automated collector sections `v6,v7,v9` only |
| Dispatcher observation | same probe, `get_observation` on seed 1 | `OBS_KEYS` has no seed/difficulty/stance/perturbation/inspection knobs; `observability: null` at full level; tools morning 390 / afternoon 390 / evening 392 / night 164; clock advanced `{day:1,ticks:0}` → `{day:2,ticks:4}` |
| Verifier contrast | `bun probe-verifier.ts` | `NO_VERIFIER true`, `MATCHING_VERIFIER true`, `MISMATCH_VERIFIER false`, `RELEASE_PATH true` — a fabricated-but-consistent commitment publishes through the release path without recomputation |

## Stage documents

1. [Orientation](01-orientation.md) — what the design docs promise and what the agent can actually see about fairness knobs.
2. [Knob inventory](02-knob-inventory.md) — every observation-changing knob from the `--seed 1` run, and which ones the fairness record names.
3. [Evidence assembly](03-evidence-assembly.md) — who builds V1 evidence, and what the automated collector emits.
4. [Fairness evidence shape](04-fairness-evidence-shape.md) — `FairnessModelEvidence` fields, optionality, and the null-knob hole.
5. [Coverage check](05-coverage-check.md) — comparing observing knobs against pinned sections.
6. [Missing-section probe](06-missing-section-probe.md) — drop-one-section through the public CLI.
7. [Publication attempt](07-publication-attempt.md) — publishing incomplete/fabricated evidence through the tool surface.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a fixed-seed 365-day year emits vs. what the record claims.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `evaluateFairness` and `assertFairnessSettings` only compare knobs for equality, so a record with *every* knob `null` passes V1 (`ALL_NULL_V1 pass=true`; `ASSERT_NULL_KNOBS NO_THROW`).
2. **Critical** — no production code derives `FairnessModelEvidence` from a live run; `startStateHash`/`promptHash`/`toolsHash`/`settingsHash` appear only in the gate/disclosure types, and the automated collector emits `v6,v7,v9` only (`AUTO_V1_PRESENT false`).
3. **High** — the release path never recomputes the seed commitment (`RELEASE_PATH true` with an unverified fabricated commitment); `ValidityVerifiers` is not exported through the public ops facet.

## What works

A missing V1 section **does** fail closed through the public CLI (exit 1, `"required evidence was not supplied"`). Dropping any one of the nine sections blocks publication. This is the one part of the slice that behaves as `lat.md/validity.md#Publication gates` promises.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus the root `README.md` (per the prompt); no `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**` content was read. Primary anchors: `lat.md/design-decisions.md#Evidence over claims`, `lat.md/validity.md#Publication gates`, `lat.md/validity.md#Independent verifiers`, `lat.md/validity-evidence.md#Capabilities and disclosure`, `lat.md/validity-evidence.md#Automated evidence assembly`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/provenance-integrity.md#Cross-linking`.
