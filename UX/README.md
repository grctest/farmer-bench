# FarmBench local operator dashboard and human-play plan

Status: planning. Stack revised 2026-12-07: Elysia.js, Astro.js, shadcn/ui, Tailwind CSS.
Target: FarmBench 0.1.x on Bun 1.3+ (Elysia runs on Bun).
Owner: UX/operator tooling.

This folder is the implementation plan for two connected features:

1. A local operator dashboard served by `farmbench serve` that shows configuration, runs, replays, timelines, reports, seasons, and live progress.
2. A human-play and autonomy toggle inside that dashboard: the same simulation can be driven by a local/cloud AI, by a human, or by a copilot that proposes and a human approves.

The plan deliberately does not change the engine, scoring rules, catalog, or simulation physics. The existing CLI is already a thin operator surface over library APIs, the tool dispatcher is shared by models and humans, and persisted runs are already read models. The work is a new presentation and session layer.

## Decisions at a glance

| Area | Decision | Rationale |
|---|---|---|
| Server location | `src/_elysia/app/**` | Separate Elysia project; imports the benchmark through its public surface and stays outside the root architecture gate |
| Web location | `src/_astro/**` | Separate Astro project; outside the architecture gate; own tsconfig and package lock |
| HTTP framework | Elysia.js | Bun-native, TypeBox-native (already a dependency), maintained routing/validation/SSE plugins |
| Web build | Astro.js | Compiles static pages and data, owns file-based page routing, emits static output served by Elysia |
| Static serving | `@elysia/static` `staticPlugin` | Serves Astro's `src/_astro/dist` from Elysia; no Astro adapter for Bun is needed because the output is static |
| Interactive UI | React islands inside Astro | shadcn/ui is React-based, so interactive regions hydrate as islands while pages stay static |
| UI components | shadcn/ui `base-rhea` on Base UI primitives | Accessible, copy-in components we own; no bespoke dialog/menu/combobox implementations |
| Styling | Tailwind CSS v4 | Required by shadcn/ui; tokens stay in one CSS entry |
| Charts | shadcn charts (Recharts) | Trustworthy chart primitive instead of hand-drawn SVG |
| Server state | `@nanostores/query` | Caching, retries, and invalidation on the nanostores stack already in the template |
| Dev command | One `bun run dev` | Starts the Elysia API and the Astro dev server together via `concurrently`; no second terminal |
| Live transport | Server-Sent Events for server-to-client, POST for client-to-server | Simpler than WebSockets, reconnects with `Last-Event-ID`, enough for a local dashboard |
| Long AI runs | Child processes spawned with an argv array | Keeps the server responsive and isolates crashes |
| Human sessions | In-process session with a `HumanProvider` adapter | Needs live state and turn-by-turn interaction |
| Autonomy levels | `autopilot`, `copilot`, `advisor`, `manual` | Clear evidence labels; only `autopilot` is AI-comparable |
| Human evidence | Provider namespace `human`, separate human board | Never mix human or hybrid results into the AI leaderboard |
| Default hints | Off; advisor is opt-in | "Intuitive" means good affordances, not hand-holding |
| Round budget | Exact parity by default; relaxed practice mode opt-in | Preserves comparability |
| Undo | Disabled in scored runs; practice mode branches from a snapshot | Avoids silent score manipulation |
| Seed visibility | Visible locally; stripped from public exports | Matches existing disclosure rules |

## Stack

Use the latest release of each package and pin the resolved versions in `bun.lock` at install time. Versions are deliberately not recorded here; `bun install` resolves them and the lockfile is the record.

| Package | Role |
|---|---|
| `elysia`, `bun-types` | HTTP server, routing, schema validation, SSE (already installed in `src/_elysia/app`) |
| `@elysia/static` | `staticPlugin` serving Astro's built dashboard assets (already at the root; also declare it in `src/_elysia/app`) |
| `@elysia/jwt` | Signed bearer JWTs for operator and session authentication (already at the root; also declare it in `src/_elysia/app`) |
| `astro` | Static page compilation and file-based page routing (7.x installed) |
| `@astrojs/react` | React island integration required by the shadcn `.tsx` primitives (to add) |
| `@astrojs/check` | Type and template checking for `astro check` |
| `shadcn`, `@shadcn/react`, `@base-ui/react` | shadcn `base-rhea` CLI and Base UI primitives |
| `tailwindcss`, `@tailwindcss/vite`, `tw-animate-css`, `@fontsource-variable/inter` | Styling, animation, and the Inter font |
| `cmdk`, `lucide-react`, `class-variance-authority`, `cn` | Command palette, icons, and shadcn utilities |
| `nanostores`, `@nanostores/query`, `@nanostores/persistent`, `@nanostores/async` | State, server-state cache, persistence, async atoms |
| `recharts` | Charts used by shadcn chart components |
| `shiki` | Code and log highlighting |
| `date-fns`, `react-day-picker`, `embla-carousel-react`, `react-resizable-panels`, `input-otp` | Date, calendar, carousel, panels, and OTP primitives used by shadcn components |
| `react`, `react-dom` | Island runtime |
| `concurrently` | Runs the Elysia API and Astro dev server under one `bun run dev` |

Rules:

- New dependencies must pass `bun run security` (lockfile audit) before merging.
- `src/_astro/**` and `src/_elysia/**` are outside the architecture gate, but each still passes its own checks: `astro check`, `biome check src/_astro`, `astro build`, and the Elysia typecheck/tests.
- The server keeps `protocol.ts` framework-free; Elysia schemas reference it rather than redefining payload types.
- Astro owns page routing and static compilation. No second bespoke router, form library, chart library, or component primitives are added alongside these.
- No Astro adapter for Bun is added. Astro emits static output and Elysia serves it with `@elysia/static`.

## Document index

| Doc | Contents | Read when |
|---|---|---|
| [01-product-scope.md](01-product-scope.md) | Goals, non-goals, personas, autonomy model, user journeys, success criteria | Before designing anything |
| [02-system-architecture.md](02-system-architecture.md) | Layers, module layout, process model, data flow, dependency choices | Before writing code |
| [03-server-api.md](03-server-api.md) | HTTP/SSE protocol, endpoints, envelopes, validation, limits | Implementing the server or client |
| [04-human-play-and-autonomy.md](04-human-play-and-autonomy.md) | `HumanProvider`, turn queue, mode state machine, copilot, resume, scoring | Implementing human mode |
| [05-frontend.md](05-frontend.md) | Astro pages, React islands, screens, components, state, forms, map, accessibility | Implementing the dashboard |
| [06-persistence-and-evidence.md](06-persistence-and-evidence.md) | Run identities, stores, manifests, result cards, human board, resume, disclosure | Touching storage or scoring |
| [07-security-and-operations.md](07-security-and-operations.md) | Threat model, localhost binding, CSRF, path safety, job spawning, secrets, failure modes | Before exposing any endpoint |
| [08-testing-and-quality-gates.md](08-testing-and-quality-gates.md) | Test pyramid, fixtures, gate matrix, performance and accessibility checks | Before merging |
| [09-implementation-roadmap.md](09-implementation-roadmap.md) | Milestones, task IDs, dependencies, acceptance criteria, effort | Planning sprints |
| [10-risks-and-open-questions.md](10-risks-and-open-questions.md) | Risk register, open decisions, recommended defaults | Reviewing the plan |

## Reading paths

- Product review: 01, then 04, then 10.
- Server engineer: 02, 03, 07, 08.
- Frontend engineer: 02, 05, 03, 08.
- Simulation/runner engineer: 04, 06, 08.
- Operator or benchmark lead: 01, 09, 10.

## Grounding in the existing code

The plan builds on these existing seams. Line references are to the current tree.

- `runCli(args, writeOutput, writeError, environment)` at `src/farmbench/cli.ts:71` is already injectable, so the server can reuse command functions instead of shelling out for read views.
- `openRunStore(path, { readonly: true })` at `src/farmbench/persistence/run-store.ts:271` supports read-only handles with WAL and a busy timeout.
- `createManagedRun` at `src/farmbench/persistence/run-manager.ts:67` and `finishManagedRun` at `src/farmbench/persistence/run-manager.ts:234` own the run directory lock, store, result card, and archive lifecycle.
- `ProviderAdapter` at `src/farmbench/providers/types.ts:272` is the turn boundary; a human or copilot adapter can implement it.
- `runProviderDay` at `src/farmbench/providers/session.ts:359` owns phase loops, round budgets, reflection, and prompt assembly.
- `executeAttempt` at `src/farmbench/season/attempt.ts:367` already ties a provider loop to a managed run, scoring, provenance, and archive sealing.
- `openReplayCursor` at `src/farmbench/runner/replay-cursor.ts:75` supplies paged frames and diffs.
- `appendSeasonProgress` at `src/farmbench/season/progress.ts:36` is an append-only, fsynced journal already suitable for live progress.
- `ToolDefinition` at `src/farmbench/tools/registry-types.ts:57` exposes domain, action, phase, availability, prerequisite, read-only, dry-run, and input schema metadata for schema-driven UI.
- `MAX_TOOL_CALLS_PER_ROUND` at `src/farmbench/runner/limits.ts:13` and `invokeBatch` at `src/farmbench/runner/dispatcher.ts:1655` let a UI batch up to twelve calls into one round.
- `buildObservation` at `src/farmbench/engine/observe.ts:2931` is already the display model for fields, herds, finance, alerts, deadlines, and opportunities.

## What this plan explicitly does not do

- It does not change simulation physics, scoring, catalogs, or golden artifacts.
- It does not add 3D graphics or attempt to compete with farming games.
- It does not put human or AI-assisted results on the AI leaderboard.
- It does not expose provider keys, and it does not publish seeds in public artifacts.
- It does not require a hosted multi-user service. The server is local-first.

## Definition of done

The plan is done when all of the following are true:

- `bun run dev` starts the Elysia API and the Astro dev server together from one command; `bun run serve` (or the `farmbench serve` alias) serves the built dashboard in production.
- The server starts on `127.0.0.1`, serves the Astro dashboard through `@elysia/static`, and cleanly shuts down.
- The dashboard lists runs and seasons from the data directory and renders replay frames, diffs, timelines, reports, and leaderboards read-only.
- An AI run or season can be started, watched live, and canceled from the dashboard.
- A human run can be started, played through schema-driven tool forms, paused, resumed after a server restart, and scored into the separate human board.
- Copilot mode can propose AI calls and require human approval before dispatch.
- Human, copilot, and hybrid results are labeled and cannot reach the AI leaderboard.
- The full existing `bun run check` chain passes, plus the new web and server tests described in 08.
- `lat.md/` and `CHANGELOG.md` are updated for the implemented behavior.

## Terminology

- **Run**: one persisted farm attempt under `runs/{provider}/{modelKey}/{runId}`.
- **Season**: a manifest and report grouping multiple runs, usually one or more models over a seed set.
- **Session**: a live human or copilot interaction backed by a run.
- **Turn**: one provider invocation, corresponding to one round of tool calls.
- **Autonomy**: who chooses the calls for a turn.
- **Scored run**: a run whose result card is eligible for a board.
- **Practice run**: a run explicitly marked unranked, allowing relaxed budgets or snapshot branching.
- **Hybrid**: a run whose turns came from more than one autonomy source.
