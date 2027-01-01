# Verification — web client and human play

All commands were run from `/workspace/farmer-bench` unless noted. `bun` is 1.5.0. No golden/reference artifact was regenerated and no full 467-file `web:test` run was performed (per the lightweight verification constraint).

## Final consolidated targeted run

```bash
cd src/_astro && bun test \
  tests/game-actions.test.ts tests/security-desk.test.ts tests/apiary-desk.test.ts \
  tests/carryover-plan.test.ts tests/owner-day-side-income.test.ts \
  tests/winter-wheat-card.test.ts tests/virtual-office-animals.test.tsx \
  tests/game-desks.test.ts tests/r294-agent2-claim-receipt.test.tsx \
  tests/r309-agent2-claim-appeal.test.tsx tests/sale-estimate.test.ts \
  tests/crop-plan.test.ts tests/action-catalog-matrix.test.ts \
  tests/field-stand-card.test.ts tests/memory-notebook.test.ts \
  tests/dairy-plan.test.ts tests/herd-plan.test.ts tests/manure-plan.test.ts \
  tests/pest-plan.test.ts tests/backlog-r16-agent2.test.tsx \
  tests/farm-plan-panel.test.ts tests/input-plan.test.ts \
  tests/program-plan.test.ts tests/season-plan.test.ts \
  tests/integrity-desk.test.ts tests/route-query.test.ts tests/wizard-smoke.test.tsx
```

Result: **502 pass / 0 fail** (`Ran 502 tests across 27 files`, exit 0).

## Focused seam suite (audit "verified working" items)

```bash
cd src/_astro && bun test \
  tests/operator-session.test.ts tests/schema-form.test.ts \
  tests/schema-form-entities.test.tsx tests/schema-form-entries.test.tsx \
  tests/use-store.test.ts tests/play-screen-session-reset.test.tsx \
  tests/play-screen-staged-batch.test.tsx
```

Result: **15 pass / 0 fail** (exit 0).

## Per-area runs used while triaging (all exit 0 after fixes)

- `cd src/_astro && bun test tests/game-actions.test.ts tests/route-query.test.ts` → 43 pass / 0 fail.
- `cd src/_astro && bun test tests/security-desk.test.ts tests/apiary-desk.test.ts` → 19 pass / 0 fail.
- `cd src/_astro && bun test tests/carryover-plan.test.ts tests/owner-day-side-income.test.ts` → 16 pass / 0 fail.
- `cd src/_astro && bun test tests/winter-wheat-card.test.ts tests/sale-estimate.test.ts tests/crop-plan.test.ts` → 66 pass / 0 fail.
- `cd src/_astro && bun test tests/virtual-office-animals.test.tsx tests/game-desks.test.ts` → 53 pass / 0 fail.
- `cd src/_astro && bun test tests/r294-agent2-claim-receipt.test.tsx tests/r309-agent2-claim-appeal.test.tsx tests/integrity-desk.test.ts tests/apiary-desk.test.ts` → 22 pass / 0 fail.
- `cd src/_astro && bun test tests/action-catalog-matrix.test.ts` → 7 pass / 0 fail.
- `cd src/_astro && bun test tests/field-stand-card.test.ts tests/memory-notebook.test.ts` → 26 pass / 0 fail.
- `cd src/_astro && bun test tests/dairy-plan.test.ts tests/herd-plan.test.ts tests/manure-plan.test.ts tests/pest-plan.test.ts tests/backlog-r16-agent2.test.tsx` → 182 pass / 0 fail.
- `cd src/_astro && bun test tests/season-plan.test.ts tests/farm-plan-panel.test.ts tests/input-plan.test.ts tests/program-plan.test.ts` → 59 pass / 0 fail.
- `cd src/_astro && bun test tests/virtual-office-animals.test.tsx` → 10 pass / 0 fail.
- `cd src/_astro && bun test tests/action-catalog-matrix.test.ts tests/game-actions.test.ts` (initial reproduction of H1 failures before fixes) → failures reproduced: `lime` inputs, duplicate `chain-audit` id, `consult` conditional schema alternatives.

## Lint / format

```bash
bunx biome check <31 touched files>
```

Result: non-zero due to pre-existing format/lint diagnostics in the touched files (e.g. `noShadow`, `organizeImports`, pre-existing formatter drift). Our edited blocks were kept as-is / one line was reformatted; the remaining diagnostics predate this pass.

## Commands that could not complete (environment limits)

- `bun run web:types` → exit 1: `EROFS: read-only file system, mkdir '/home/opencode/.config/astro'` (Astro telemetry cannot write home config).
- `HOME=/tmp ASTRO_TELEMETRY_DISABLED=1 bun run web:types` → Astro started (`[types] Generated`) but was terminated by the 180 s timeout before diagnostics completed. No type errors were reported before termination.
- No remaining references to the removed season exports were found: `rg -n "SEASON_TABS|parseSeasonQuery|serializeSeasonQuery|SeasonQuery|SeasonTab" src tests` → no matches.
