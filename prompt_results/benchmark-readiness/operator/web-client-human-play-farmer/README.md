# Web client and human-play farmer

Audit of the Astro web client and human-play loop at `src/_astro` and `src/farmbench/{runner,cli}/play.ts`: does the browser surface the same honest state, routes, schema forms and human-play session the API publishes, and never store or display secrets or raw seeds?

Lens: `lat.md/web-client.md`, `lat.md/operator-dashboard.md#Human sessions and autonomy`, `#Protocol and errors`, `#Read-only evidence routes`, `lat.md/public-api.md#Tool envelopes`, `README.md`.

> **Implementation status (post-fix):** All findings are resolved and verified — no partial or deferred items. The originally failing guided-farm/desk projection tests now pass (see `verification.md` and the Implementation status section of `findings-and-fixes.md`): 502 pass / 0 fail across the 27 touched test files. The dead season routing helpers are removed, and the lens library explicitly labels its public fixture seeds. Original audit evidence below is retained.

## Index

| Stage | Document |
| --- | --- |
| 1. Shell and routes | [01-shell-and-routes.md](01-shell-and-routes.md) |
| 2. Mode chooser / AI cockpit | [02-mode-chooser-ai-cockpit.md](02-mode-chooser-ai-cockpit.md) |
| 3. API client and queries | [03-api-client-and-queries.md](03-api-client-and-queries.md) |
| 4. Operator session | [04-operator-session.md](04-operator-session.md) |
| 5. SSE and hooks | [05-sse-and-hooks.md](05-sse-and-hooks.md) |
| 6. Play workspace and schema forms | [06-play-workspace-and-schema-forms.md](06-play-workspace-and-schema-forms.md) |
| 7. Human play loop | [07-human-play-loop.md](07-human-play-loop.md) |
| 8. Evidence pages | [08-evidence-pages.md](08-evidence-pages.md) |
| 9. Error states | [09-error-states.md](09-error-states.md) |
| 10. Evidence (tests) | [10-evidence-tests.md](10-evidence-tests.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Method

Read every non-test `lat.md` doc, the root `README.md`, and the cited Astro/runner modules; traced live callers; ran focused component/unit tests and the full `web:test` suite deterministically with happy-dom. No live provider or network call was made.

## Headline results

- The audited core seams (route query parsing, operator session exchange, schema-form adapters, store hook, play staged batch/session reset) pass their focused tests.
- The full `web:test` suite is **not green**: 2300 pass / 41 fail (2341 tests across 467 files), concentrated in guided-farm action catalog and desk projection components.
- No client code stores an operator token; legacy `sessionStorage` token is explicitly removed.
- The lens library renders raw fixture seed strings; the run/compare headers also include base seeds (server side), so “never displays raw seeds” is not literally true across all surfaces.

## Deliverable location

`prompt_results/benchmark-readiness/operator/web-client-human-play-farmer/`
