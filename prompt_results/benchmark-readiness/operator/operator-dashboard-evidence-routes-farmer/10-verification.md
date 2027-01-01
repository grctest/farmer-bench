# Stage 10 — Verification

## Documented contract

`lat.md/operator-dashboard.md#Verification` says server sources typecheck under `src/_elysia/app/tsconfig.json`, `astro check`/`astro build` typecheck/compile the web client, and server unit tests cover protocol validation, run-reference safety, redaction, provider-key storage and routes, and serve-argument parsing.

## What was run

- `cd src/_elysia/app && bun test tests/operator-auth.test.ts tests/security.test.ts tests/run-ref.test.ts tests/redact.test.ts tests/protocol.test.ts tests/serve-args.test.ts` → **68 pass / 0 fail** (134 expects).
- `cd src/_elysia/app && bun test tests/sse.test.ts tests/jobs.test.ts tests/provider-models.test.ts tests/baseline-evidence.test.ts tests/lens-evidence.test.ts tests/job-persistence.test.ts tests/redact.test.ts` → **38 pass / 0 fail** (867 expects).
- Full server suite (`cd src/_elysia/app && bun test`) → **324 pass / 7 fail** over 61 files (the run took ~21 minutes). The 7 failures are projection/desk tests: `backlog-r16-agent1`, `backlog-r19-agent1`, `backlog-r26b-agent1`, `observation`, `observation-r8-agent2`, `seed-desk-ticket`.
- Real end-to-end smoke (`createServerApp` with temp data dir + token): `/api/health` 200; `/api/config` 401 without token, 200 with exchanged cookie; `/api/runs` 200; bad run ref 400; missing run 404; `/api/reference/lenses` 200; unknown model provider 400; `/api/jobs` list 200 and start 202.

## Broken or missing

- **Medium — the verification path is not a route test.** `rg -n "createServerApp" src tests` finds only `app.ts` and `serve.ts`; no committed test mounts the assembled app. All the checks above had to be written as ad-hoc probes.
- **Web tests are not green** (see the companion web-client audit): `web:test` has 41 failures across guided farm/desk components. That does not block the operator API, but it means the dashboard's browser verification is currently failing.

## Fix

- Add a `tests/server-app-smoke.test.ts` that constructs `createServerApp` with a temp data dir and asserts the probe sequence above (no token → 401, exchange → cookie, config/masks, runs, jobs, evidence routes, bad ref).
- Gate route changes on the focused suites listed above rather than the 21-minute full suite; fix or isolate the 7 projection failures separately.
