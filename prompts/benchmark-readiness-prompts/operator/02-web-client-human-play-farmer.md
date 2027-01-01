# Prompt: The web-client and human-play farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the web client surfaces the same honest state, routes, schema forms and human-play session the API publishes, and never stores or displays secrets or raw seeds**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the browser/human-play surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/web-client.md` — shell/navigation, API client and state, game logic, islands/pages, components and schema forms.
- `lat.md/operator-dashboard.md#Human sessions and autonomy` — what human play may and may not do.
- `lat.md/operator-dashboard.md#Protocol and errors` — the wire envelope the web client unwraps.
- `lat.md/public-api.md#Tool envelopes` — the envelope shape a form/preview must handle.
- `lat.md/operator-dashboard.md#Read-only evidence routes` — the evidence pages the client can show.

From these documents first, understand how the web client, SSE stream and human-play session are supposed to work, and what "the browser never gets a secret or raw seed" must guarantee.

## 2. Audit objective

Audit the web-client and human-play path as an operator plays it. Do not invoke a live model provider or remote network; use local unit/component tests, happy-dom and recorded wire shapes where needed. Exercise: mode chooser → AI cockpit → run detail, the operator-session token exchange, a schema form with aliases/oneOf/required fields, a tool search narrowed by entity, a preview/dry-run panel, an SSE reconnect and a human-play session save/resume. Confirm that no token is stored client-side, seed redaction holds, and the UI reflects real envelope/state instead of inventing values. The audit is not about farm profitability; it is about whether the client and human play are live, honest and reachable.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real fetch/state/route effect, not a static placeholder):

1. **Shell and routes** — do `AppShell.astro`, the sidebar modes and `route-query.ts#RUN_TABS` route every documented page without a dead path?
2. **Mode chooser / AI cockpit** — do `ModeChooser.tsx` and the AI page use only live providers and carry the documented season defaults and brief?
3. **API client and queries** — does `api` unwrap the envelope, map errors to `ApiClientError`, and do query stores/keyed invalidations refetch on the right atoms?
4. **Operator session** — does `createOperatorSession` exchange the URL fragment once for an HttpOnly cookie and never persist the title token in local storage?
5. **SSE and hooks** — do `subscribeEvents`, `useEventStream`, `useStore` and `useResource` report connection status, ignore malformed frames and tear down cleanly?
6. **Play workspace and schema forms** — do the tool browser, schema-form adapters (required fields, aliases, `oneOf`/`anyOf`, arrays, ID pickers) and dry-run previews reflect the published schema rather than hard-coded assumptions?
7. **Human play loop** — do `PlaySession` / `runPlayCommand` allow the documented human turn loop and preserve run state across save/resume without exposing RNG internals (`redactSeeds`, `isRngSeedKey`)?
8. **Evidence pages** — do the baseline/lens evidence pages reconcile with the server evidence digest rather than showing stale or fabricated values?
9. **Error states** — do the error boundary, shared loading/empty/error states and toasts surface the real API error code rather than swallowing it?
10. **Evidence** — do the component tests/`web:test` (and, if quick, `web:types`) show this path works, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that the client surfaces are wired to the real API and that no secret/seed path leaks. Specifically verify:

- `src/_astro/src/api/client.ts#api`, `#ApiClientError`; `src/_astro/src/api/operator-session.ts#createOperatorSession`; `src/_astro/src/api/queries.ts`; `src/_astro/src/api/sse.ts#subscribeEvents`
- `src/_astro/src/hooks/use-store.ts#useStore`, `#useEventStream` in `src/_astro/src/hooks/use-event-stream.ts`, `#useResource` in `src/_astro/src/hooks/use-resource.ts`
- `src/_astro/src/state/ui-state.ts`, `src/_astro/src/lib/route-query.ts#RUN_TABS`
- `src/_astro/src/components/common/error-boundary.tsx`, `src/_astro/src/components/common/states.tsx`, `src/_astro/src/components/common/game-ui.tsx`, `src/_astro/src/components/common/game-flows.tsx`
- `src/_astro/src/game/wizard.ts`, `src/_astro/src/game/juice.ts`, `src/_astro/src/islands/ModeChooser.tsx`
- `src/farmbench/runner/play.ts#PlaySession`, `src/farmbench/cli/commands/play.ts#runPlayCommand`
- Confirm that no client code reads/stores a raw operator token or a raw RNG seed, and that every UI route points at a registered page.
- Find live callers for every helper the docs name; a published component/function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the web client, SSE, schema forms and the human-play loop. Do not audit farm mechanics beyond what these surfaces display or on which they call tools. Do not weaken a redaction/error test; report the gap instead. Expected rejections (bad session, malformed frame, seed redaction) are successful outcomes; a silent leak is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/operator/web-client-human-play-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the client/human-play loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a small component/route test showing the observed result.
