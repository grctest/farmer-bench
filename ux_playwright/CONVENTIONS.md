# ux_playwright conventions

Every spec mirrors one prompt in `../gameplay_ux_prompts/` and is constructed
from that prompt's own acceptance criteria. The specs are UX acceptance tests
for Guided Farm (`/game`), run against the Elysia app.

## Layout

`specs/<category>/<slug>.e2e.ts` mirrors
`gameplay_ux_prompts/<category>/<slug>.md` exactly, including subfolders such
as `consequences/animals` and `extra-prompts/validity`.

## Spec shape

Use `specs/scenario-prompts/01-chicken-farmer.e2e.ts` as the exemplar.

1. Imports: `sharedChecks, test` (plus `startFarm`, `expect` when used) from
   `support/fixtures.ts`, `loadPrompt` from `support/prompts.ts`, probes from
   `support/probes.ts` and flow helpers from `support/flows.ts`. Count the
   `../` from the spec's folder to `ux_playwright/`: `specs/plan-prompt/x.e2e.ts`
   uses `../../support/`, `specs/extra-prompts/validity/x.e2e.ts` uses
   `../../../support/`.
2. A JSDoc block: the prompt title plus the Guided Farm bullets from the
   prompt's `## Where it appears` section, wrapped at 80 columns.
3. `const prompt = loadPrompt('<category>/<slug>.md');`.
4. `test.describe(prompt.title, () => { ... })` containing:
   - `sharedChecks();` under the comment
     `// The criteria almost every prompt repeats, written once.`
   - one test for every acceptance criterion the shared checks do NOT cover,
     under the comment `// Prompt-specific criteria, verbatim from the prompt.`

## Every criterion gets a real test

The title is the criterion copied verbatim (including the trailing period),
optionally followed by a ` - <aspect>` suffix when one criterion needs two
tests. Quote with single quotes, or double quotes when the criterion contains
an apostrophe. Escaping through a backslash is fine (`\'`), the checker
unescapes the literal before comparing.

The body does one of three things, in order of preference:

1. **Verify it** with a probe or direct assertions when the surface exists.
   Scope assertions to the desk, dialog or card the prompt names, and assert
   the player-visible promise: the words, the numbers, the units, the block.
2. **Verify part of it and expect the rest to fail**: assert what works, then
   `test.fail(true, 'gap: <exactly what is missing and why>')` and assert the
   ideal behaviour. `test.fail` keeps the suite green while the gap exists and
   turns red the day the ideal assertion starts passing, which is the signal
   to remove the marker. The reason must name the missing surface or wrong
   behaviour precisely, never "not implemented".
3. **Never** use `test.fixme`, an empty body, or a weakened assertion that
   passes trivially (e.g. asserting a generic heading instead of the
   criterion's subject). No `test.skip` for a criterion: a skip hides it.

Rules:

- Do not reword, merge, split or drop a criterion.
- Criteria covered by `sharedChecks()` are not re-tested: exactly these six
  sentences (see `SHARED_CRITERIA` in `support/prompts.ts`):
  - A student can complete the core task without reading JSON or a tool name.
  - Every expensive or irreversible action has a preview and a confirmation.
  - Every irreversible or expensive action has a preview and a confirmation.
  - Every irreversible action has a preview and a confirmation.
  - The result is visible in the journal/inbox and can be inspected.
  - The result is visible in the journal/inbox and inspectable.
- Never touch the prompt files: the prompt library is the source of truth.
- Never edit `support/`, `scripts/`, the config or another spec.
- Do not run the whole suite (agents run in parallel against one server).

## The probe library (`support/probes.ts`)

Each probe is a real, parameterized check for a recurring criterion family.

| Probe | Use for |
|---|---|
| `plainLanguage(page, { scope? })` | "no JSON or tool name" on a surface |
| `noEngineIds(page, { scope?, allow? })` | "no raw id" on a surface |
| `noRawCodes(page, { scope? })` | "codes appear as plain-language refusals" |
| `previewThenConfirm(page, { actionId? })` | "preview and confirmation" for one action |
| `journalReceipt(page, { actionId? })` | "result visible in the journal and inspectable" |
| `axeClean(page, { dialog? })` | "axe serious/critical clean" |
| `noOverflow360(page, { dialog? })` | "360 px has no horizontal overflow" |
| `escapeClosesAndFocusReturns(page, { actionId? })` | "keyboard-complete with focus returned" |
| `keyboardShortcuts(page)` | the global keyboard path (`?`, `j`, `h`) |
| `reducedMotion(page)` | "reduced motion keeps the meaning" |
| `unitsOnNumbers(page, { scope? })` | "units are labelled" on tabular readouts |
| `cashBalances(page, { call })` | "cash moves exactly once and adds up" |
| `batchRollsBack(page)` | "a failed batch leaves no applied row" |
| `idempotencyConflict(page)` | "a reused call id is refused, not replayed" |
| `dryRunIsShadowed(page)` | "a preview never changes the farm" |
| `phaseLockRefusal(page)` | "Night is locked for changes" |
| `deskExplainsEmptyState(page, { desk })` | "an empty desk explains itself" |

## Flow helpers (`support/flows.ts`)

- UI: `startFarm(page, { name?, seed?, days? })`, `openOffice(page, tab?)`,
  `openAction(page, actionId)`, `runAction(page, actionId?)`,
  `closeAction(page)`, `openTray(page, tab)`, `advancePhase(page)`,
  `advanceDay(page)`.
- API (fast-forward, same endpoints the UI calls):
  `createSession(request, { seed?, days?, practice? })`,
  `openSession(page, sessionId)`, `sessionDetail`, `turnContext`,
  `submitTurn(request, sessionId, calls)`, `previewCalls`,
  `advanceSession(request, sessionId, 'phase' | 'day')`,
  `stopSession(request, sessionId)`.
- Always stop API-created sessions in a `finally` block.

Useful action ids (from the dock's `data-game-action`): `plant`,
`buy-livestock`, `order-input`, `hire-worker`, `buy-machine`, `sell`,
`harvest`, `spray`, `fertilize`, `irrigate`, `feed`, `apply-lime`,
`manage-workforce`, `train-worker`, `end-phase`.

## Verify

```bash
cd /workspace/farmer-bench/ux_playwright

# structure of your slice: every criterion has a real test, no placeholders
/workspace/.bun/bin/bun run scripts/check-specs.ts --list <file-list>

# your specs parse and register as Playwright tests
node node_modules/@playwright/test/cli.js test --list <spec paths...>

# typecheck, when other agents are not writing concurrently
../node_modules/typescript/bin/tsc -p tsconfig.json
```

`<file-list>` is a text file with one prompt path per line, relative to
`gameplay_ux_prompts/` (e.g. `sales-prompts/01-seasonal-price-path-farmer.md`).
