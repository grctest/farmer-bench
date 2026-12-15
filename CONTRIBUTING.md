# Contributing to FarmBench

This project tracks implementation status in `plans/18-programming-todo-plan.md`.
A task is done only when its **Acceptance** is demonstrated by a test, not by inspection.

## Setup

```sh
bun install --frozen-lockfile
bun run check
```

`bun run check` runs `lint`, `types`, `arch`, `catalog`, `realities:check`, and `test`.
Use the same commands locally and in CI (see `.github/workflows/ci.yml`).

## Workflow

1. Pick a task ID from `plans/18-programming-todo-plan.md` (for example `M2-08`).
2. Add or update production code under `src/farmbench/`.
3. Add acceptance tests under `tests/` that directly assert the task Acceptance.
4. Run:

   ```sh
   bun run lint
   bun run types
   bun run arch
   bun run catalog
   bun test
   ```
5. If you change `tests/golden/**`, include the trailer `Golden-Update: true`
   in your commit message and add an `Unreleased` `CHANGELOG.md` bullet with a
   `Comparability:` note.

## Dashboard and human play

The operator dashboard is split into two projects outside `src/farmbench`: the Elysia server in `src/_elysia/app` and the Astro web client in `src/_astro`. Both are outside the root architecture gate and own their tsconfig and lockfile.

```sh
bun run dev         # run both projects
bun run web:check   # astro check + biome + astro build
bun run serve:types # Elysia project typecheck
bun run serve:test  # Elysia project tests
```

Server code imports the benchmark through `src/farmbench/index.ts` and keeps `protocol.ts` framework-free. Human play reuses the dispatcher, phase loop, round budget, and scoring; do not duplicate benchmark rules in the server. Human and hybrid evidence must never enter the AI leaderboard.

## Documentation comments

The doc-comment gate (`scripts/check-docs-coverage.ts`) requires every exported
declaration to keep a doc comment, but a comment is a signpost, not a
document: keep it to one line saying what the symbol is for. Design rationale
belongs in `lat.md/`, not in the source file.

- One line per export: what it is for, in plain words. A short second line is
  fine when a caller could otherwise misuse it (units, bounds, authority).
- Anything longer -- invariants, calibration notes, ownership, what must stay
  in sync, plan history -- goes into the `lat.md/` section that owns the
  concept, linked from the comment with `// @lat: [[section-id]]`.
- Do not restate the implementation: step-by-step narratives, "was split
  from", "Phase N", "wave", "no behavior change" and other changelog or
  archaeology language are deleted, not preserved. The current state is
  described once, in the present tense, in `lat.md/`.

```ts
// @lat: [[catalog#Crops]]
/** Canonical crop key joining catalog JSON, CROP_IDS order and tool args. */
```

## Knowledge graph (`lat.md/`)

`lat.md/` is a code-grounded knowledge graph, not a place for analysis or work
tracking. Each section must describe something implemented: module architecture,
a design decision embodied in `src/farmbench/`, domain or business logic, an
invariant, or an enforced test spec. There are no decorative helpers: a change
counts only when a gate, report, artifact or settled path consumes it. Link
outward with
`[[src/farmbench/...#symbol]]` (also `[[scripts/...]]`, `[[tests/...]]` and
gate-verified `[[docs/reference/...]]` artifacts) and back with `// @lat:`
comments. Run `lat check` before proposing a change; it validates links and
section structure, and `AGENTS.md` treats it as a required post-task check.

Do not put these in `lat.md/`:

- audit, readiness, or remediation journals and dated "current state" snapshots
- code-quality reviews, known-gap lists, improvement proposals, or "deferred work"
- prompt catalogs, navigation/meta guides, or prose that points at `plans/`,
  `README.md`, or `CHANGELOG.md` instead of at source symbols

Those belong in `latest_plans/` (audits, analyses and improvement plans, with
archived history in `latest_plans/archive/`), `plans/` (work items), or
`CHANGELOG.md` (release history). If a fact is a gap, record only the
implemented state — for example "X is advisory and has no settlement caller" —
not a recommendation to change it. Keep every leading paragraph short so search
snippets stay useful; see `AGENTS.md` for the section structure rules.

The dashboard projects follow the same rule. Every `src/_elysia/app` and
`src/_astro` TypeScript source carries `@lat` anchors into
[[operator-dashboard]], and each test file is cited by a spec in
`lat.md/tests/`. `.astro`, CSS and JSON files cannot carry code refs, so they
reach the graph through links from `lat.md/` only. `scripts/check-lat-coverage.ts`
enforces the source-side rule in `bun run check`.

## Architecture boundaries

`src/farmbench/engine/**` must not import from `tools`, `providers`, `runner`,
`observe`, or `persistence` (bare or relative). `scripts/check-architecture.ts`
enforces this, and `tests/unit/architecture.test.ts` covers it as a unit test.

## Catalogs

Catalog data lives under `src/farmbench/catalog/data/`. Every estimate must keep
its `provenance` block. Do not invent calibrated values; mark provisional data
as `estimate`/`low` and track replacement work under `M2-14`/`M2-20`.

## Pull requests

Fill out `.github/PULL_REQUEST_TEMPLATE.md`, link the plan task ID, describe the
acceptance test evidence, and note golden comparability when applicable.
