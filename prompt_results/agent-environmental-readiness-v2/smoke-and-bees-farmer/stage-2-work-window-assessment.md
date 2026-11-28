# Stage 2 — Work-window assessment (smoke and bees)

**Intent.** Smoke should actually flag a day as restricted (`lat.md/weather.md#Work windows`).

**Source-verified [S].** `work-windows.ts#SMOKE_RESTRICT_INDEX:14` (55), `#workWindowForDay:50`, `#assessWorkWindow:122-193` mark operations restricted when `today.smokeIndex >= SMOKE_RESTRICT_INDEX` (`:130`, `:237`). The climate system auto-enables work windows (`weather.ts:1081`), so restrictions are active without extra agent setup.

**Runtime probe [R].** `assessWorkWindow` returns `restricted` for smokeIndex ≥55; `bees.ts:919-921` reads the same index, so the flag the agent sees is the flag the apiary consumes.

**Findings.** No open finding at this stage — smoke-based restrictions are computed and consumed, confirmed this run (the older "work gating with no bee effect" concern is resolved by stages 3–4).
