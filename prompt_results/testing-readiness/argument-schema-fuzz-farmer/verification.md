# Verification

## Fixed setup

Seed 1 (as instructed), current `realism_v1` ruleset, 365-day horizon, source-only. Runtime **not re-probed**: no dispatcher probe, test suite, full check chain or live model provider; no lat CLI.

## Evidence classes

- **source-verified** - a guard, caller or schema construction was read at the cited file:line and the outcome follows by inspection.
- **committed-artifact** - none used.
- **runtime-probed** - none; no runtime probe was authorized.

All findings are source-verified. The fuzz matrix in the README states source-determined outcomes; no malformed call was executed.

## What was verified

- Full reads: `tools/registry-types.ts`, `runner/tool-validation.ts`, `core/errors.ts`, `tools/registry/memory.ts`, `tools/registry/clock.ts`, `tools/registry/work-windows.ts`, `tools/registry/market-input-read.ts`, `tools/registry/market-sale-redirect.ts`, `tools/registry/documents.ts`, `tools/registry/info-common.ts`, `tools/registry/profit-levers.ts`, `tools/registry/harvest-logistics.ts`, `tools/registry/emergency-response.ts`, `tools/registry/disaster-aid.ts`.
- Targeted reads: `tools/registry.ts` (schema construction, required alternatives, registry assembly, phase/state filters, schema export), `tools/input-schema-fallbacks.ts` (surface helpers, common keys, fallback resolution, typed args, `toolArgSchema`, rollout report), `tools/input-schema-fallbacks.json` (inventory head), `runner/dispatcher.ts` (guard order, normalization, envelope, classification, commit), `tools/tool-codes.ts`.
- Design docs: `README.md`, `lat.md/tool-domains.md`, `tools.md`, `error-model.md`, plus the registry-group sections of `scheduler.md`, `finance.md`, `information-programs.md` and `events-markets.md`.

## What was not verified

- No tool was invoked; all accept/reject statements are read from source conditions.
- The 98 registry files (about 75k lines) were sampled, not read exhaustively. Domain documents say explicitly which tools were sampled; per-tool claims for unread files are limited to the shared registry construction (required alternatives, aliases, fallback schema rules).
- The generated inventory was inspected at its head and through `ALL_TOOL_ARG_KEYS` composition, not enumerated token by token.
- `api-manifest.json` and `public/ops-runner.ts` were not exhaustively diffed against the registry.

## Search queries used

```
grep -rho "domain: '[a-z_]*'" src/farmbench/tools/registry/*.ts src/farmbench/tools/livestock/*.ts | sort | uniq -c
grep -rho 'requiredStringArg(' src/farmbench/tools | wc -l   (and stringArg/numberArg/stringArgAny)
grep -rn "canonicalToolCode" src/farmbench --include '*.ts'
grep -rn "donorHerdId|recipientHerdId" src/farmbench --include '*.ts'
grep -rn "name: '" src/farmbench/tools/registry/<file>.ts
head -c 1200 src/farmbench/tools/input-schema-fallbacks.json
```

## Evidence summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 6 | FZ-01, FZ-02, FZ-03, FZ-04, FZ-05, FZ-06 |
| Low | 4 | FZ-07, FZ-08, FZ-09, FZ-10 |

Verdict: **partially functional** - the dispatch boundary and envelopes are sound and predictable, but the provider schema and the generated validation surface disagree with each other and with handler coercion in the ways above.
