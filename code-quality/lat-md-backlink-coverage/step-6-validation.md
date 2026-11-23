# Step 6 — Validation evidence (no fixes applied)

This step records the real output of the two authorized read-only validation commands. Because this is an analysis-only audit, **no repository file was changed to make either command pass**; the failures below are the baseline the proposed fixes must clear.

## 1. `lat check`

Tool form: `lat_check` → `Check failed`. Full detail captured with the direct binary:

```sh
/home/opencode/.npm/_cacache/_npx/ae5daf321c26c2fa/node_modules/.bin/lat check 2>&1
# EXIT=1
```

Output (14 errors; one audit-folder path segment is redacted here per the spec's scope guardrail — reproduce with `lat check` for the literal text):

```text
- lat.md/agent-readiness.md:49: broken link [[<redacted>/README.md]] — repository file or directory "<redacted>/README.md" not found

- lat.md/machinery-labor.md:29: broken link [[src/farmbench/engine/labour-management.ts#resignationRisk]] — symbol "resignationRisk" not found in "src/farmbench/engine/labour-management.ts"

- lat.md/machinery-labor.md:29: broken link [[src/farmbench/engine/labour-management.ts#moraleBand]] — symbol "moraleBand" not found in "src/farmbench/engine/labour-management.ts"

- lat.md/tool-domains.md:47: broken link [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStorage]] — symbol "manageBeesStorage" not found in "src/farmbench/tools/livestock/registry-livestock-bees-actions.ts"

- lat.md/weather.md:29: broken link [[src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS]] — symbol "COMPOUND_DISASTER_CAMPAIGNS" not found in "src/farmbench/engine/weather.ts"

- lat.md/weather.md:29: broken link [[src/farmbench/engine/weather.ts#compoundDisasterSchedule]] — symbol "compoundDisasterSchedule" not found in "src/farmbench/engine/weather.ts"

- lat.md/weather.md:29: broken link [[src/farmbench/engine/weather.ts#activeCompoundDisasters]] — symbol "activeCompoundDisasters" not found in "src/farmbench/engine/weather.ts"

- tests/unit/engine/w6-livestock-environment.test.ts:41: @lat: [[unit-engine#Livestock environmental seams]] — no matching section found

- tests/unit/engine/wave-i-certifications-programs.test.ts:46: @lat: [[unit-engine#Engine unit tests#wave I certification and program fixes]] — no matching section found

- tests/unit/engine/wave-i-certifications-programs.test.ts:257: @lat: [[unit-engine#Engine unit tests#wave I ecosystem and finance tool fixes]] — no matching section found

- tests/unit/engine/wave-i-certifications-programs.test.ts:444: @lat: [[unit-engine#Engine unit tests#wave I engine wiring fixes]] — no matching section found

- tests/unit/tools/p0-land-integrity.test.ts:106: @lat: [[unit-tools#Tool unit tests#p0 land integrity]] — no matching section found

- lat.md/agent-readiness.md:63: section "lat.md/agent-readiness#Agent readiness audits#V3 findings remediation (current implemented state)" leading paragraph is 489 characters (max 250, excluding [[wiki links]]).

- lat.md/tests/unit-engine.md:1915: section "lat.md/tests/unit-engine#Engine unit tests#P0 contract integrity" leading paragraph is 321 characters (max 250, excluding [[wiki links]]).

14 errors found
```

### Classification

| Category | Count | In scope for this prompt? |
|---|---:|---|
| Broken source-symbol wiki links | 6 | Yes — F-01 |
| Dangling repository-path link | 1 | Yes — F-05 (fix must not reintroduce an audit-folder reference) |
| Dangling `@lat:` test-spec backlinks | 5 | No — `tests/**` and `lat.md/tests/**` are guardrailed; F-10 records them |
| Overlong leading paragraphs | 2 | 1 in scope (`agent-readiness.md:63`, F-08); 1 in `lat.md/tests/**` out of scope |

Notably, `lat check` does **not** flag the 24 zero-backlink modules or the 21 bare-named symbols: a link into a real symbol validates even when the source never links back. That is why the graph can be one-way while the checker passes that portion.

## 2. `bun run check`

`bun` is not on `PATH`; the local binary `/workspace/.tools/bun` was used:

```sh
timeout 240 /workspace/.tools/bun run check > /tmp/opencode/bun-check.out 2>&1
# EXIT=1
```

Key output:

```text
$ bun run lint && bun run file-size && bun run function-size && bun run types && bun run arch && bun run orphans && bun run unused-exports && bun run floating-promises && bun run cycles && bun run catalog && bun run realities:check && bun run checklist:check && bun run security && bun run methodology:check && bun run api:check && bun run release-check && bun run reference:check && bun run test
$ biome check src tests scripts
scripts/bench/livestock-cohorts-bench.ts:30:21 lint/suspicious/noShadow ...
...
Checked 1183 files in 3s. No fixes applied.
Found 42 errors.
Found 295 warnings.
Found 1 info.
check ━━ ...
  × Some errors were emitted while running checks.
error: script "lint" exited with code 1
error: script "check" exited with code 1
```

Rule counts visible in the captured output: 14 `lint/suspicious/noShadow` diagnostics; the remaining errors are formatter diagnostics (diffs show `␍` CRLF artifacts). The aggregate stops at its first step, so `file-size`, `function-size`, `types`, `arch`, `catalog`, `api:check`, and `test` never ran. This is a pre-existing baseline failure, unrelated to documentation backlinks; it is recorded as validation blocker F-09, not as a proposed backlink fix.

## Post-audit expectation

After the in-scope fixes in `findings-and-fixes.md` are implemented by a later request, `lat check` should drop from 14 errors to 6: the 5 guardrailed test-spec errors plus 1 out-of-scope leading-paragraph error in `lat.md/tests/**`. The 8 in-scope errors (6 broken symbol links, 1 dangling repository link, 1 overlong leading paragraph) are fully addressable by the proposed edits. `bun run check` must be repaired independently before its downstream gates can provide evidence.
