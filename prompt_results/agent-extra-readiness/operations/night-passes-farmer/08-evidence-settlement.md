# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that nightly execution holds, or is it cosmetic?

## What works

- **source-verified** every execution becomes a persisted `AUTOMATION_EXECUTED` notice with rule id, kind, reason and optional enabling tool/target/field (`scheduler/index.ts:2318-2345`), so a 365-day run leaves an auditable Night log.
- **source-verified** rules, assets and their condition are part of `FarmState`, so a replay with the same seed reproduces the same Night decisions.
- **source-verified** `runNightAutomations` performs real state mutations through the automation-effects writers (stage 5) and charges annual maintenance and labour each Night.

## Gaps

- No committed test asserts per-kind coverage (each `AUTOMATION_RULE_KINDS` entry executes a real effect or is explicitly advisory), so the `security` notice-only kind could multiply unnoticed.
- No test pins the Night pass order.

## Fix

- Add a table-driven test over `AUTOMATION_RULE_KINDS` asserting `applied === true` and a changed state hash for every non-advisory kind (with a bound, serviced, powered asset), plus one asserting `security` is labelled advisory.
