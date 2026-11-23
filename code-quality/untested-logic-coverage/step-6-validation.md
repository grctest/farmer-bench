# Step 6 — Validation

All commands were run read-only from `/workspace/farmer-bench`. `bun` is not on `PATH`; the pinned 1.3.14 binary at `./node_modules/.bin/bun` was used. `lat check` was run via the installed `lat` CLI to capture full output (the `lat_check` tool only returned "Check failed"). No repository file was written to make a check pass.

## Results

| Check | Result | Key output |
|---|---|---|
| `bun run types` | **PASS** | `$ tsc --noEmit` → exit 0 |
| `bun test` (full) | **FAIL / TIMEOUT (baseline)** | Killed by 480 s wall clock (`TEST_EXIT=124`). Two failures observed before termination: `tests/unit/agent-readiness-v2-crossfile.test.ts:56` expected `manage_bees`, got `send_to_processing`; `tests/unit/engine/grid-tick-wiring.test.ts` "planted zone stands accrue GDD through the agronomy tick" timed out after 5000 ms. A prior 300 s attempt also timed out with the same apiary failure. |
| `bun run test:coverage` (full) | **NOT COMPLETED (baseline)** | Superseded by focused `--coverage` runs below; full suite exceeds the available wall clock. |
| Focused `bun test --coverage` | **PASS (evidence only)** | See table in [step 1](step-1-locate-gaps.md). Examples: `rng.ts` 93.26% lines; `errors.ts` 91.80% (uncovered 202-206); `tool-codes.ts` 99.79% with lcov `DA:579,0`; `persisted-json.ts` 64.15% (uncovered 135-199); `tool-validation.ts` 97.37% with `DA:56,0`. |
| `lat check` | **FAIL (baseline)** | 14 pre-existing errors, listed below. |

## `lat check` baseline output (verbatim error lines)

```
- lat.md/agent-readiness.md:49: broken link [[prompts/environmental-prompts/README.md]] — repository file or directory "prompts/environmental-prompts/README.md" not found
- lat.md/machinery-labor.md:29: broken link [[src/farmbench/engine/labour-management.ts#resignationRisk]] — symbol "resignationRisk" not found
- lat.md/machinery-labor.md:29: broken link [[src/farmbench/engine/labour-management.ts#moraleBand]] — symbol "moraleBand" not found
- lat.md/tool-domains.md:47: broken link [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStorage]] — symbol not found
- lat.md/weather.md:29: broken link [[src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS]] — symbol not found
- lat.md/weather.md:29: broken link [[src/farmbench/engine/weather.ts#compoundDisasterSchedule]] — symbol not found
- lat.md/weather.md:29: broken link [[src/farmbench/engine/weather.ts#activeCompoundDisasters]] — symbol not found
- tests/unit/engine/w6-livestock-environment.test.ts:41: @lat: [[unit-engine#Livestock environmental seams]] — no matching section found
- tests/unit/engine/wave-i-certifications-programs.test.ts:46: @lat: [[unit-engine#Engine unit tests#wave I certification and program fixes]] — no matching section found
- tests/unit/engine/wave-i-certifications-programs.test.ts:257: @lat: [[unit-engine#Engine unit tests#wave I ecosystem and finance tool fixes]] — no matching section found
- tests/unit/engine/wave-i-certifications-programs.test.ts:444: @lat: [[unit-engine#Engine unit tests#wave I engine wiring fixes]] — no matching section found
- tests/unit/tools/p0-land-integrity.test.ts:106: @lat: [[unit-tools#Tool unit tests#p0 land integrity]] — no matching section found
- lat.md/agent-readiness.md:63: leading paragraph is 489 characters (max 250)
- lat.md/tests/unit-engine.md:1915: section "…#P0 contract integrity" leading paragraph is 321 characters (max 250)

14 errors found
```

## Interpretation for the coverage work

- The six dangling `@lat:` backlinks mean the enforced spec surface is already inconsistent: test groups exist with no matching `lat.md/tests/**` section. Any future implementation of the proposals must not add to this count — each new describe needs a real spec section (see [step 2](step-2-pick-suite.md)).
- The two full-suite failures are unrelated to the proposed modules (apiary opportunity ordering and a 5 s tick timeout under load) and were left untouched, per the read-only rule and the scope guardrail against loosening tests.
- All validation outcomes above are **baseline**: they were recorded before any change and will need re-running after a separately authorized implementation. This analysis folder itself contains only Markdown and therefore does not affect `bun test` or `lat check`.
