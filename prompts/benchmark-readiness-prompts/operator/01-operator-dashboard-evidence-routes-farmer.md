# Prompt: The operator-dashboard evidence-routes farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the operator HTTP surface authenticates, redacts, contains paths, exposes read-only evidence routes and runs jobs without leaking secrets or letting a caller escape its run directory**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the operator server — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/operator-dashboard.md` — server composition, HTTP entry, protocol and errors, path safety, provider keys, read-only evidence routes, jobs/live events, human sessions and autonomy, verification.
- `lat.md/web-client.md#API client and state` — the operator-session and token-exchange contract the server must honour.
- `lat.md/public-api.md#Tool envelopes` — the envelope shape the HTTP protocol wraps.
- `lat.md/provenance-integrity.md#Cross-linking` — evidence artifacts and their content hashes.

From these documents first, understand how the server entry, routes, auth, redaction and job runtime are supposed to work, and what fail-closed security and read-only evidence must guarantee.

## 2. Audit objective

Audit the operator dashboard server as an operator and as a hostile caller. Do not invoke a live model provider or provider API; use local server tests, fake provider keys and temp run directories where needed. Exercise: a missing/expired operator token, a valid token exchange, a path traversal attempt on a run ref, a provider-key-config read, an evidence-route read, a job start/history read, and an SSE/live-event read. Confirm that nothing outside the run root is reachable and no secret is echoed. The audit is not about farm profitability; it is about whether the server's auth, redaction, containment and evidence surfaces are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real route/auth/redaction effect, not a stub or notice-only result):

1. **Server composition and entry** — do `createServerApp`, `parseServeArgs` and `runServeCommand` wire every documented route, request id and error shape?
2. **Protocol and errors** — do the request schemas (`CreateSessionRequestSchema`, `TurnSubmissionSchema`, `AdvanceRequestSchema`, `PreviewRequestSchema`, `ProviderKeySetSchema`) validate rather than pass through, and does `ApiError`/`toApiError` keep codes and details?
3. **Operator auth** — are `MIN_OPERATOR_TOKEN_LENGTH`, `signOperatorToken`, `ConsumedTokenStore`, `OPERATOR_COOKIE`, `operatorCookie`, `OperatorSessionStore` and `DEFAULT_OPERATOR_SESSION_IDLE_MS` enforced on every protected route?
4. **Security plugin** — does `securityPlugin` set the documented security headers and fail closed on missing/invalid sessions?
5. **Path safety and redaction** — do `resolveRunDirectory`, `assertContained`, `decodeRunRef`, `encodeRunRef` and `routeParam` prevent traversal, and does `configView` redact secrets?
6. **Provider keys** — do `PROVIDER_KEY_IDS`, `ProviderKeyStore`, `ProviderModelCatalog` and `PROVIDER_MODEL_CACHE_TTL_MS` avoid echoing stored keys and avoid a stale model catalog?
7. **Read-only evidence routes** — do `baseline-evidence.ts` (`BASELINE_ARTIFACT_PATH`, `BASELINE_SEED_DIGEST_SCHEME`) and `lens-evidence.ts` (`LENS_ARTIFACT_PATH`, `buildLensEvidence`) expose only read-only, verified evidence (including digest checks)?
8. **Jobs and live events** — do `JobRegistry`, `JobRunner`, `buildJobCommand`, `childEnvironment`, `JOB_HISTORY_FILE`, `MAX_PERSISTED_JOBS` and `tailSeasonProgress` bound history, pass a clean environment and stream truthful progress?
9. **Human sessions and autonomy** — do `HumanProvider`, `HumanSession`, `buildHumanLeaderboard`, `isRngSeedKey`, `redactSeeds`, `previewDetails` and `promptBudgetView` keep autonomy labels, seed redaction and budget views honest?
10. **Verification** — does the documented verification path exercise the routes end to end, or is it a stub?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether each helper/route is reachable from the server entry and cannot be bypassed. Specifically verify:

- `src/_elysia/app/src/app.ts#createServerApp`, `src/_elysia/app/src/serve.ts#runServeCommand`, `src/_elysia/app/src/serve-args.ts#parseServeArgs`
- `src/_elysia/app/src/auth/token.ts#MIN_OPERATOR_TOKEN_LENGTH`, `#signOperatorToken`; `src/_elysia/app/src/auth/consumed-tokens.ts#ConsumedTokenStore`; `src/_elysia/app/src/auth/cookies.ts#OPERATOR_COOKIE`, `#operatorCookie`; `src/_elysia/app/src/auth/operator-sessions.ts#OperatorSessionStore`
- `src/_elysia/app/src/paths.ts#resolveRunDirectory`, `src/_elysia/app/src/run-ref.ts#assertContained`, `#decodeRunRef`, `#encodeRunRef`
- `src/_elysia/app/src/redact.ts#configView`, `src/_elysia/app/src/provider-keys.ts#PROVIDER_KEY_IDS`, `#ProviderKeyStore`, `src/_elysia/app/src/provider-models.ts#ProviderModelCatalog`
- `src/_elysia/app/src/baseline-evidence.ts`, `src/_elysia/app/src/lens-evidence.ts`
- `src/_elysia/app/src/jobs/registry.ts#JobRegistry`, `src/_elysia/app/src/jobs/runner.ts#JobRunner`, `src/_elysia/app/src/jobs/kinds.ts#buildJobCommand`, `src/_elysia/app/src/jobs/environment.ts#childEnvironment`, `src/_elysia/app/src/jobs/persistence.ts#JOB_HISTORY_FILE`, `#MAX_PERSISTED_JOBS`
- `src/_elysia/app/src/sessions/human-provider.ts#HumanProvider`, `src/_elysia/app/src/sessions/manager.ts#HumanSession`, `src/_elysia/app/src/sessions/observation.ts#redactSeeds`
- Confirm every documented route is actually registered on `createServerApp` and that a missing/expired session is rejected rather than defaulted.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the operator dashboard server, its auth/containment and evidence routes. Do not audit farm mechanics except where the HTTP surface exposes them. Do not weaken a security guard, token check or containment test; report the gap instead. Expected rejections (traversal, bad token, key echo) are successful outcomes; a silent allow is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/operator/operator-dashboard-evidence-routes-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the server loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a small local route test/probe showing the observed result.
