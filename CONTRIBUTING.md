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
