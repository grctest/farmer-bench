# Architecture boundary repair — analysis index

This folder is a **read-only audit** of FarmBench's module boundaries. It follows
`code-quality-prompts/11-architecture-boundary-repair.md` in full, including the
"ANALYSIS ONLY — READ-ONLY AUDIT" banner. No source, test, config, `lat.md/`, or
generated file was changed. Every "fix" below is a **proposal**, recorded in
`findings-and-fixes.md` for a later, explicitly authorized implementation pass.

## Documents

| Document | Contents |
|---|---|
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with Evidence / Effect / Fix, exact file + symbol + line, and recommended fix order. |
| [before-after-import-graph.md](before-after-import-graph.md) | Consolidated BEFORE (verified) and proposed AFTER import graphs. |
| [step-1-collect-violations.md](step-1-collect-violations.md) | Gate output, independent AST-verified import census, BEFORE graph. |
| [step-2-classify-edges.md](step-2-classify-edges.md) | Each offending edge classified as layer violation / runtime cycle / orphan / enforcement gap. |
| [step-3-apply-sanctioned-fixes.md](step-3-apply-sanctioned-fixes.md) | Proposed leaf relocations and context/barrel-preserving repairs; proposed AFTER graph. |
| [step-4-preserve-contracts.md](step-4-preserve-contracts.md) | Export/barrel, system-order, and seed contracts that each proposal must preserve. |
| [step-5-update-documentation.md](step-5-update-documentation.md) | `@lat:` backlinks and `lat.md/` wiki links to move with each relocated symbol. |
| [step-6-validation.md](step-6-validation.md) | Architecture-gate, full-check, golden, unit-test, and `lat check` results with key output. |

## Headline result

The three authoritative architecture gates **currently pass** on the pinned
Bun 1.3.14: `bun run arch`, `bun run cycles`, and `bun run orphans` all report
success, and an independent TypeScript-AST census found **zero** engine→outer
edges and **zero** runtime SCCs (dynamic imports included). The repair work is
therefore not about removing an active cycle; it is about closing the gap
between the *documented* full layer order and the *enforced* single rule, and
about relocating six sets of shared primitives that currently sit in higher
layers than their consumers.

## Grounding

Design intent was read from `lat.md/architecture.md#Module layers`,
`lat.md/design-decisions.md#Cycle-free module graph`,
`lat.md/scripts-and-tooling.md`, `lat.md/testing.md`,
`lat.md/tool-plumbing.md`, `lat.md/state-seams.md`, `README.md`, and
`CONTRIBUTING.md`. The authoritative rules were read from
`scripts/check-architecture.ts`, `scripts/check-import-cycles.ts`,
`scripts/check-orphan-modules.ts`, and `tests/unit/architecture.test.ts`.
`plans/`, `deferred/`, `lat.md/tests/**`, and `lat.md/.cache/**` were not used as
design sources. A fixed seed (`--seed 1`) was used for the documented CLI probe
intent; no live model provider was invoked.
