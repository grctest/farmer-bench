# Step 6 — Validation evidence

| Check | Command / method | Result | Label |
|---|---|---|---|
| Graph | `node_modules/.bin/lat check` | All checks passed (exit 0, 31.7 s) | runtime-probed |
| Graph wrapper | `lat_check` tool | "Check failed" (no detail); CLI authoritative | runtime-probed |
| Types | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| Format/lint | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |
| Function-size gate | Faithful reimplementation of `scripts/check-function-length.ts` under Node | **12 functions > 800 lines** (largest 1,193); gate would exit 1 | runtime-probed (reimplementation) |
| File-size gate | Faithful reimplementation of `scripts/check-file-length.ts` under Node | **12 baselined source files grew past baseline**; gate would exit 1 | runtime-probed (reimplementation) |
| Aggregate | `bun run check` | NOT RUN — `bun` not installed | blocker |
| CLI probes | `farmbench --help`, `catalog check`, `smoke`, `run` | NOT RUN — `bun` not installed | blocker |

Gate measurement detail [runtime-probed]: function offenders are `crop-completion.ts#applyHarvestCompletion` 1193, `registry/machinery.ts` anonymous 1072, `registry-work-order-activation.ts#activateOperationWorkOrder` 1022, plus 9 more. File offenders include `observe-views.ts` 3521 > 3467, `observe-alerts.ts` 2383 > 2377, `registry/machinery.ts` 3164 > 3119. `lat.md/code-quality-improvements.md:33` independently records both gate failures [committed-artifact].
