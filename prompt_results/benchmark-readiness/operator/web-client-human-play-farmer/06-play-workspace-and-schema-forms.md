# Stage 6 — Play workspace and schema forms

## Documented contract

`lat.md/web-client.md` says the play workspace groups cards by role, narrows the tool browser by selected entity with an explicit all-tools toggle, persists pinned/recent tools, and renders tool JSON schemas with required fields first, `allOf` merge, `oneOf`/`anyOf` variant pickers, arrays/nested objects, entity pickers and dry-run previews. Generated provider schemas collapse alias pairs to one snake_case key, and read tools keep identity/filter/paging arguments.

## What works

- `src/_astro/src/islands/PlayScreen.tsx` mounts the workspace with session creation, live turn context, field grid, holdings, weather, inbox, tool browser, schema forms, staged batch with preview, phase advance, practice branch, history and SSE.
- `src/_astro/src/components/forms/schema-form.tsx#SchemaForm` implements enum/number/boolean/array/nested-object/`oneOf` variants/entity pickers, defaults, readOnly and “More options”.
- `src/_astro/src/lib/tool-schema.ts#focusToolSchema` collapses alias properties to snake_case and backs entity-key detection.
- `src/_astro/src/dev/dialog-context.ts#harnessContext` supplies synthetic tool views/turn context for the dialog harness.
- Focused tests all pass: `schema-form.test.ts` (readOnly lock), `schema-form-entities.test.tsx` (picker and manual hint), `schema-form-entries.test.tsx` (numeric-looking strings), `play-screen-staged-batch.test.tsx` (plan cap), `play-screen-session-reset.test.tsx` (clears staged batch/form on session switch).

## Broken or missing

- **High (test suite failure) — schema-form/action catalog tests fail.** Full `web:test` shows:
  - `guided farm action catalog > surfaces the lime rate and spreader instead of hiding them in JSON` now receives extra `acres` and `incorporation_planned` inputs (expected `[tonsPerAcre, spreaderId]`, received includes `acres`, `incorporation_planned`).
  - `livestock specialist actions as guided verbs > gives every guided action a unique id` fails (duplicate guided action ids).
  - `tool dialog smoke matrix > every required schema alternative is represented as a field` fails.
- The tests are evidence that the schema-form/action catalog no longer matches the published tool schemas; the UI may be showing extra fields or duplicate actions.

## Fix

- Regenerate/refresh the action-field metadata and adapter overrides for `lime` (hide or intentionally expose `acres`/`incorporation_planned` in `action-fields.ts`/`action-catalog.ts`), make guided action ids unique (prefix by tool or verb family), and update the dialog smoke expectations after confirming which schema alternative is missing.
