# Frontend

This document specifies the Astro dashboard: page routing, React islands, screens, components, state, forms, the field map, styling, accessibility, and performance.

## 1. Stack

- Astro 7.x with static output for page compilation and file-based routing.
- React islands through `@astrojs/react` for interactive regions; pages are `.astro` files. The initialized template does not include the React integration yet.
- TypeScript with `astro/tsconfigs/strict` and the `@/*` alias.
- shadcn/ui `base-rhea` style on Base UI primitives (`@base-ui/react`) with `@shadcn/react`; no bespoke dialog, menu, table, or combobox implementations.
- Tailwind CSS v4 through `@tailwindcss/vite`, with tokens in `src/_astro/src/styles/global.css` and the Inter variable font.
- shadcn charts (Recharts) for charts; the field map stays a small purpose-built SVG.
- `nanostores` for state: `@nanostores/query` for server state, `@nanostores/persistent` for display preferences, `@nanostores/async` for async atoms. Live state via `EventSource`.
- shadcn `Command` (cmdk) for the command palette, and Shiki for code/log display.
- No additional hand-written router, component library, chart library, or CSS framework beyond these.

## 2. Build and tooling

`src/_astro/astro.config.mjs` already registers the Tailwind Vite plugin. Add the React integration and the `/api` proxy:

```js
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    server: { proxy: { '/api': 'http://127.0.0.1:4310' } },
  },
});
```

`src/_astro/package.json` already defines `dev`, `build`, `preview`, and `astro`. Root orchestration scripts:

```json
{
  "dev": "concurrently -k \"bun run --cwd src/_elysia/app dev\" \"bun run --cwd src/_astro dev\"",
  "serve": "bun run --cwd src/_elysia/app start",
  "web:dev": "bun run --cwd src/_astro dev",
  "web:build": "bun run --cwd src/_astro build",
  "web:preview": "bun run --cwd src/_astro preview",
  "web:types": "bun run --cwd src/_astro astro check",
  "web:lint": "biome check src/_astro",
  "web:check": "bun run web:types && bun run web:lint && bun run web:build"
}
```

The Elysia app currently defines only `dev`; add `start`, `typecheck`, and `test` scripts there so the root commands above resolve.

`astro build` emits static HTML, hydrated islands, and hashed assets to `src/_astro/dist`. Astro generates the HTML; there is no hand-written page shell and no custom bundler script. `src/_astro/dist/` is added to `.gitignore`. In production Elysia serves it with `staticPlugin` from `@elysia/static`; in development `concurrently` runs Elysia and the Astro dev server under one `bun run dev`.

## 3. Routing

Astro owns page routing through `src/_astro/src/pages`:

```text
/                 index.astro      overview
/runs             runs.astro       list; detail via ?run=<runRef>&tab=
/seasons          seasons.astro    list; detail via ?season=<id>&tab=
/play             play.astro       session via ?session=<id>
/jobs             jobs.astro       list; detail via ?job=<id>
/compare          compare.astro
/settings         settings.astro
```

The data directory is unknown at build time, so dynamic identities live in query parameters rather than path segments:

```ts
interface RunQuery { run?: string; tab?: 'summary' | 'replay' | 'timeline' | 'report' | 'transcript' }
interface SeasonQuery { season?: string; tab?: 'summary' | 'leaderboard' | 'progress' }
interface PlayQuery { session?: string }
interface JobsQuery { job?: string }
interface CompareQuery { left?: string; right?: string }
```

`src/_astro/src/lib/route-query.ts` parses and serializes these queries with pure functions. Unknown or malformed values fall back to the list view with a toast. Links are ordinary URLs and are shareable within the local machine.

## 4. App shell

```text
+--------------------------------------------------------------+
| Header: FarmBench | mode badge | day/phase | cash | NAV | conn |
+-----------+--------------------------------------------------+
| Nav       | Main content                                     |
| Overview  |                                                  |
| Runs      |                                                  |
| Seasons   |                                                  |
| Play      |                                                  |
| Jobs      |                                                  |
| Compare   |                                                  |
| Settings  |                                                  |
+-----------+--------------------------------------------------+
| Event rail: alerts, deadlines, pending turn, job status      |
+--------------------------------------------------------------+
```

Header contents:

- Product name and version.
- Current route context (run id, season id, or session id).
- Autonomy badge when in a session.
- Simulation clock when in a session.
- Cash and NAV when a farm state is loaded.
- Connection indicator for SSE (`live`, `reconnecting`, `offline`).

The event rail is collapsible and persists its state in localStorage.

## 5. Screens

### 5.1 Overview

Data: `/api/config`, `/api/catalog`, `/api/runs?limit=10`, `/api/seasons`.

Sections:

- Configuration card: data directory, seed mode, log level, provider configured booleans, observability, perturbation, stance.
- Catalog card: counts by domain, content hash, validation status.
- Recent runs table with outcome and NAV.
- Recent seasons with attempt counts.
- Quick actions: start run, start season, play, open runs.

Empty state: explains `farmbench serve`, the data directory, and how to create the first run.

### 5.2 Runs

Data: `/api/runs` with filters.

- Filter bar: provider, outcome, season, text search on run id.
- Table columns: run, provider/model, season, outcome, NAV, profit, created, badges (manifest, archive, result card).
- Row click opens the run detail.
- Pagination with 50 per page.
- Sort by created, NAV, outcome.

### 5.3 Run detail

Tabs: Summary, Replay, Timeline, Report, Transcript.

Summary:

- Identity and status.
- Score breakdown: opening and terminal NAV components, profit, outcome, basis.
- Provenance: catalog hash, rules hash, engine version, observability, perturbation, difficulty.
- Artifact status: manifest, archive, result card, grid records.
- Actions: verify (read-only), export bundle (optional later), open in compare.

Replay:

- Frame slider with tick/day/phase labels.
- Frame summary cards: cash, NAV, delta.
- Diff view between two frames: ledger postings, events, notices, lots, work orders, tool calls.
- State inspector for a single frame: observation projection, ledger, events.
- Keyboard: left/right step, shift for ten frames, `d` toggles diff.

Timeline:

- Chronological entries grouped by day.
- Filter by kind: day log, event, transcript.
- Ordering diagnostics badge when entries lack a sequence.

Report:

- Minimal run report from the stored score.
- NAV audit table.
- Download JSON (local file).

Transcript:

- Paged provider turns.
- Each turn: day/phase/round, tool calls, error code, usage.
- Expandable prompt fingerprint and response preview.
- Human turns are labeled by autonomy source.

### 5.4 Seasons

- Season list with id, models, attempts, rankable count, failures, created.
- Detail tabs: Summary, Leaderboard, Progress.
- Leaderboard table: rank, model, runs, median NAV, min/max, small-sample badge.
- Progress: live journal entries with status chips and timestamps.
- Start season dialog.

### 5.5 Play

The core human screen. Three columns on wide screens, stacked on narrow.

Left: farm navigator.

- Day/phase/round header.
- Map.
- Field list, herd list, work orders, inventory, finance shortcuts.

Center: context panel.

- Selected entity summary.
- Available actions grouped by domain and filtered by current phase.
- Staged batch list with reorder, remove, dry-run, and submit.
- Round budget bar.

Right: event rail.

- Alerts.
- Deadlines.
- Recent results.
- Advisor panel (if enabled).
- History of turns.

Top controls:

- Autonomy segmented control (`Manual`, `Advisor`, `Copilot`) with a lock icon in scored runs.
- Advance phase, advance day, reflection.
- Save and exit.
- Practice badge when applicable.

Pending turn modal:

- Shows the turn request, rounds left, and available tools.
- In copilot, shows the AI proposal with approve/edit/reject.
- In manual, opens the composer.
- Cannot be dismissed without submitting, canceling, or handing back.

Command palette (`Ctrl/Cmd+K`):

- Search all available tools by name, domain, description.
- Selecting a tool opens its form prefilled from the current selection.
- Expert mode shows raw JSON arguments.

### 5.6 Jobs

- Job list with status, kind, started, duration, exit code.
- Job detail with streamed log, progress, and cancel.
- New job dialog for run and season.
- Log viewer: monospace, auto-scroll toggle, copy, filter by stream.

### 5.7 Compare

- Two run pickers.
- Alignment by day.
- NAV and cash line charts (SVG).
- Event markers.
- Side-by-side key metrics.
- Labels for autonomy and evidence class.
- No combined rank.

### 5.8 Settings

- Provider keys: masked status, add/replace, and delete for OpenRouter and opencode.
- Read-only configuration from the server (paths, seed mode, log level, base URLs, concurrency).
- Display preferences: theme (light/dark/system), density, event rail default, number format.
- Seed visibility preference for local views.
- Keys are stored on the server and never returned in full; the browser never stores them.
- Operator session: the dashboard token is exchanged for an HttpOnly cookie, and Sign out revokes it.

## 6. Component inventory

Common:

- Layout: `AppShell.astro`, `Header.astro`, `SideNav.astro`, `EventRail.astro`, `EmptyState`, `ErrorState`, `Loading`.
- shadcn primitives (already generated in `src/_astro/src/components/ui`, not hand-written): `Button`, `Badge`, `Card`, `Tabs`, `Table`, `Pagination`, `Dialog`, `Sheet`, `Toast`, `Command`, `Select`, `Input`, `Switch`, `Tooltip`, `Popover`, `Separator`, `ScrollArea`, `Skeleton`, `Alert`, `Progress`, `Chart`.
- Domain formatting: `Money`, `Percent`, `Quantity`, `SimDate`, `PhaseChip`, `OutcomeBadge`, `AutonomyBadge`.

Forms:

- `SchemaForm`: renders a JSON Schema subset.
- `FieldString`, `FieldNumber`, `FieldInteger`, `FieldBoolean`, `FieldEnum`, `FieldArray`, `FieldObject`, `FieldIdPicker`.
- `FormError`, `FormHint`, `FormSection`.
- `FormProvider` for defaults and entity context.

Farm:

- `FarmMap` (SVG), `ZoneShape`, `MapLegend`, `MapTooltip`.
- `FieldCard`, `HerdCard`, `WorkOrderCard`, `LotCard`, `FinanceCard`.
- `AlertList`, `DeadlineList`.

Play:

- `RoundBudgetBar`, `ActionList`, `ActionCard`, `BatchComposer`, `BatchItem`, `TurnModal`, `ProposalDiff`, `HistoryList`, `AdvisorPanel`, `CommandPalette`.

Replay:

- `FrameSlider`, `FrameSummary`, `DiffPanel`, `LedgerDiffTable`, `EventDiffTable`, `LotDiffTable`, `WorkOrderDiffTable`, `ToolCallDiff`.

Season:

- `LeaderboardTable`, `ProgressFeed`, `SeasonSummary`.

Charts:

- shadcn `Chart` components backed by Recharts: `Sparkline`, `LineChart`, `ChartAxis`, `ChartLegend`. The field map is not a chart and stays a small SVG component.

## 7. State management

Three layers:

1. **Server state** (`api/`): `@nanostores/query` stores over typed fetch functions. `queries.ts` owns keys, caching, retries, and invalidation. Cache invalidation is explicit after mutations and job completion.
2. **Live session state** (`state/session-state.ts`): a reducer fed by `turn_requested`, `proposal_ready`, `turn_resolved`, `state_changed`, `phase_advanced`, `day_advanced`, `mode_changed`, `session_completed`, `session_failed`, stored in a `nanostores` atom. The reducer is pure and unit-tested.
3. **UI state** (`state/ui-state.ts`): selection, staged batch, dialog, theme, event rail visibility. The route and dynamic ids come from Astro's URL plus `route-query.ts`. Display preferences use `@nanostores/persistent` with a versioned key.

No additional global state library. `nanostores` is the single state layer, consumed by islands with its React bindings.

## 8. API client

```ts
interface ApiClient {
  getConfig(): Promise<ConfigView>;
  getCatalog(): Promise<CatalogView>;
  listRuns(filter: RunFilter): Promise<Page<RunListItem>>;
  getRun(runRef: string): Promise<RunDetail>;
  getReplay(runRef: string, query: ReplayQuery): Promise<ReplayPage>;
  getTimeline(runRef: string): Promise<TimelineView>;
  getReport(runRef: string): Promise<RunReportView>;
  startJob(request: JobRequest): Promise<JobView>;
  cancelJob(jobId: string): Promise<JobView>;
  createSession(request: CreateSessionRequest): Promise<SessionView>;
  submitTurn(sessionId: string, submission: TurnSubmission): Promise<TurnResultView>;
  advanceSession(sessionId: string, to: 'phase' | 'day' | 'reflection'): Promise<SessionView>;
  setMode(sessionId: string, mode: AutonomyMode): Promise<SessionView>;
  listTools(sessionId: string, filter: ToolFilter): Promise<ToolView[]>;
  previewCalls(sessionId: string, calls: BatchCall[]): Promise<PreviewResult[]>;
  askAdvisor(sessionId: string, question?: string): Promise<AdvisorView>;
}
```

Error handling: every method throws `ApiClientError` with `code`, `message`, `details`, and `requestId`. The UI shows a toast for transient errors and an inline error for form submissions.

Retries: GET requests retry twice on network errors with jitter. Mutations never retry automatically.

Auth: when the server is started with `--token`, the signed JWT from the startup URL fragment is stored in sessionStorage and attached as `Authorization: Bearer`. A `401` clears it and shows a reconnect message. The raw secret is never stored in the browser.

## 9. SSE hook

```ts
function useEventStream<T>(
  url: string | undefined,
  onEvent: (event: T) => void,
): { status: 'connecting' | 'open' | 'reconnecting' | 'closed'; lastEventId?: string };
```

Behavior:

- Opens `EventSource` when the URL is defined.
- Tracks `lastEventId` and reconnects with `Last-Event-ID` via a query parameter if the browser does not set the header (EventSource does not allow custom headers; the server accepts `?lastEventId=`).
- Exponential backoff: 500 ms, 1 s, 2 s, 5 s, 10 s max.
- Closes on unmount and when the route changes.
- Dispatches parsed events to the reducer; malformed events are ignored and counted.

## 10. Schema-driven forms

`SchemaForm` supports a deliberate subset of JSON Schema:

- `type: object` with `properties` and `required`.
- `type: string` with `enum`, `minLength`, `maxLength`, `pattern`.
- `type: number` and `type: integer` with `minimum`, `maximum`, `multipleOf`.
- `type: boolean`.
- `type: array` with `items` and `minItems`/`maxItems`.
- `oneOf`/`anyOf` rendered as a variant selector when each branch has a required discriminator.
- `default` values.
- `description` rendered as a hint.

Unsupported constructs (`$ref`, `allOf` beyond simple required clauses, `patternProperties`) fall back to a JSON editor with a warning. The dispatcher remains the authority; the form is a convenience, not a security boundary.

Field widgets:

- String: text input.
- Enum: select or segmented control for small sets.
- Number/integer: numeric input with step and unit suffix when the description includes one.
- Boolean: switch.
- Array of strings: token input.
- Array of objects: repeatable field group.
- Known id fields (`fieldId`, `herdId`, `lotId`, `machineId`, `productId`, `workOrderId`): picker backed by the current observation with search.

Prefill rules:

- The selected entity supplies matching ids.
- Defaults come from the schema.
- Previous successful values for the same tool in the session are offered as recent values, not auto-applied.

Validation:

- Client-side shape validation gives immediate feedback.
- Server-side dispatcher validation is authoritative.
- Errors map back to fields by argument path.

## 11. Field map

`FarmMap` is a simple SVG diagram, not a game renderer.

Input `FarmMapView`:

```ts
interface FarmMapView {
  widthM: number;
  heightM: number;
  fields: {
    fieldId: string;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    cropId?: string;
    stage?: string;
    moisturePct?: number;
    zones?: { zoneId: string; x: number; y: number; width: number; height: number; status?: string }[];
  }[];
  buildings?: { id: string; kind: string; x: number; y: number; width: number; height: number }[];
}
```

Rendering:

- A viewBox scaled to the container.
- Field rectangles with a crop color from a fixed palette.
- Zone overlays with status hatching.
- Hover tooltip with field, crop, stage, moisture, and active alerts.
- Click selects the field and filters the action list.
- A legend for crop colors and status.
- No animation beyond a subtle hover highlight.

The server derives this view from the farm state's fields and spatial records. If zones are unavailable, the field rectangle is shown alone.

## 12. Styling

`src/_astro/src/styles/global.css` is the Tailwind v4 entry and holds the shadcn CSS variables:

- Color tokens: background, foreground, card, popover, primary, secondary, muted, accent, destructive, border, input, ring, plus chart and sidebar tokens.
- Radius, spacing, and typography come from Tailwind utilities; numbers and logs use `tabular-nums` and a monospace stack.
- Density: comfortable and compact variants expressed as utility classes.

The default theme follows the system preference. Dark mode is a `.dark` token override, per shadcn's theming convention. No separate hand-maintained `tokens.css` is added.

Visual character:

- Dense but calm.
- Tables and cards, not tiles with huge illustrations.
- Color used for status, not decoration.
- Numbers right-aligned and tabular.
- No emoji in the UI.

## 13. Accessibility

- All interactive elements are native buttons, links, inputs, or have explicit roles.
- Focus is visible and managed on route change and dialog open.
- Dialogs trap focus and restore it on close.
- The command palette is keyboard-operable.
- Form errors are associated with fields via `aria-describedby`.
- Tables have captions or labelled headers.
- Charts have text summaries and data tables.
- Color is never the only status signal.
- Motion respects `prefers-reduced-motion`.
- Target contrast is WCAG AA.

## 14. Performance

- Replay pages are capped and virtualized if more than 100 rows.
- SSE events are batched with `requestAnimationFrame` before dispatch when more than 20 arrive in a frame.
- The observation projection is memoized by state hash.
- The tool list is memoized by phase and state hash.
- Forms are local; typing does not re-render the whole play screen.
- The map is memoized by `FarmMapView` identity.
- Astro ships static HTML and only hydrates the islands each page needs; the first-load island bundle target is under 300 KB gzipped.

## 15. Empty, loading, and error states

- Every screen has a skeleton or spinner under 300 ms, and a skeleton after that.
- Empty states explain the next action and link to it.
- Errors show the message, request id, and a retry button for GETs.
- A server-unreachable state keeps the last known data visible with an "offline" banner.
- A missing run shows a "not found" page with a link back to the runs list.

## 16. Testing

- Pure reducers, selectors, and `route-query.ts` parsing are unit-tested with `bun test`.
- Schema form mapping and validation are unit-tested.
- The API client is tested against a mock fetch.
- `astro check` validates pages, islands, and types; `astro build` validates that every page compiles.
- Component tests are optional in the first release; if added, use `happy-dom` and `@testing-library/react` against the islands.
- A manual smoke checklist covers every page with an empty and a populated data directory.
- Accessibility is checked with keyboard-only navigation and an automated axe pass if the dependency is approved.

## 17. Copy guidelines

- Prefer verbs: "Plant corn", "Advance phase", "Submit 3 calls".
- Explain disabled actions: "Requires a seedbed. Till first."
- Avoid anthropomorphizing the simulation.
- Do not say "recommended" unless the advisor is enabled.
- Always distinguish estimate from settled value.
