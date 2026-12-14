# Argument / schema fuzz farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/15-argument-schema-fuzz-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - every tool's schema is on the wire and the action dialog has a raw-arguments editor, and the engine already normalizes snake_case aliases and echoes ignored price keys, but there is no schema summary, fallback badge, normalized-argument receipt, phase badge or schema-versus-dispatch mismatch list.

## What the prompt asks for

- **Every tool has a real schema:** closed fallbacks cover tools without a hand-written schema, and a tool still reduced to `action` that needs more arguments is identified, not hidden.
- **Aliases normalize:** snake_case and camelCase id keys resolve before the handler runs, so a copied key is not a validation failure.
- **Errors are stable:** rejections map to canonical codes and their ok/rejected/error status is consistent across tools.
- **Bad values do not throw:** an invalid enum, out-of-range number or oversized array is rejected without crashing the session or leaving a half-applied change.
- **Envelopes narrow:** a failed call carries failure data, a successful call keeps typed data, and the two are distinguishable.
- **Phase and availability are consistent:** a tool reports its phase gate the same way the game enforces it.
- **Rejections are discoverable:** when an enabling tool exists, the rejection names it instead of a bare `NOT_FOUND`.
- **Receipt:** call identity, normalized arguments, verdict, code, plain sentence, and the raw arguments kept for editing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Schema per tool on the wire | yes | yes | partial | `ToolView.inputSchema` and `inputSchemaGenerated` (`protocol.ts:602-614`); the AI job sees the provider schema in its prompt, not the dashboard |
| Schema summary with required / optional / fallback | no | partial | no | `tool-index-dialog.tsx:86-116` shows label, tool name, domain, field count and description; `PlayScreen.tsx:780-800` adds prerequisite text |
| "Only `action`" tool identified | no | no | no | No surface flags a tool whose schema needs more than `action` |
| Raw argument editor | partial | partial | no | `action-dialog.tsx:200-210` opens `RawArgsEditor` (410-445), a JSON textarea; Manual has `SchemaForm` + staged JSON (`PlayScreen.tsx:802-820`, `:885`) |
| Duplicate keys: deterministic outcome, stated | no | no | no | `JSON.parse` (`action-dialog.tsx:433`) keeps the last duplicate silently; nothing states which value won |
| Alias pair normalizes to one key, one effect | yes | yes | yes | `normalizeToolArgKeys` (`registry-types.ts:353-380`) runs at `dispatcher.ts:1283`; the result is not echoed to the UI |
| Missing required argument names the key | partial | partial | partial | Review is disabled until required inputs are filled (`action-dialog.tsx:77-83`, `:142`); Manual states it at `PlayScreen.tsx:218-226`; server keys come back in the code |
| Wrong type / range / enum shows valid values | partial | partial | partial | Controls constrain enums and numbers (`action-catalog.ts:1090-1180`); raw JSON bypasses them and the rejection does not return the valid set |
| Oversized array rejected at the cap | partial | partial | no | `maxItems` is in the schema; the cap is not shown before the call |
| Envelope narrows ok vs rejected vs error | partial | partial | partial | `ToolEnvelopeSummary` has `ok`, `code`, `message`, `ignoredArgs`, `details` (`protocol.ts:1221-1229`); `TurnResultView` aggregates them (`protocol.ts:1231-1238`) |
| Phase badge with allowed phases and reason | partial | partial | no | `ToolView.phase` exists; the action reason says "Not available in this phase" (`action-catalog.ts:1233-1243`) but no badge lists the phases |
| Enabling tool named instead of bare `NOT_FOUND` | partial | partial | partial | `OutcomeBanner` renders `enablingTool` when present (`outcome-banner.tsx:221-231`); `ToolEnvelopeSummary` has no such field, so it is often lost |
| Receipt with normalized args and unchanged state | partial | partial | no | Journal line keeps code, message and ignored args (`GameScreen.tsx:470-507`); `stateChanged` is never rendered |
| Mismatch list | no | no | no | No comparison surface exists between provider schema and accepted arguments |
| Pinned rejection until acknowledged | no | no | no | Journal entries scroll away; the journal is local `localStorage` (`language.ts:80-153`) |
| Empty state for a first odd input | no | no | no | Nothing frames the first attempt |

Legend: yes = the requirement is met; partial = some evidence exists but the requirement is not fully met; no = no surface exists.

## Gaps

- `src/_astro/src/components/game/tool-index-dialog.tsx:86` never renders `ToolView.inputSchemaGenerated` or `ToolView.phase`, so a fallback schema and a tool's phase set are invisible in the Guided tool index.
- `src/_astro/src/game/action-catalog.ts:1206-1218` derives inputs from the schema, but nothing summarizes required, optional or fallback keys, and nothing flags a tool that is only `action` when the handler needs more.
- `src/_astro/src/components/game/action-dialog.tsx:410-445` `RawArgsEditor` is a JSON blob: no key/value rows, no type hints, no paste helper, no duplicate-key warning. A duplicate key collapses silently in `JSON.parse`.
- `normalizeToolArgKeys` (`registry-types.ts:358`) mirrors aliases but deletes nothing (`registry-types.ts:364-380`), and the normalized record is never echoed; a student cannot see that `field_id` became `fieldId`.
- `ToolEnvelopeSummary` (`protocol.ts:1221`) carries no normalized arguments, dropped keys, coercions or enabling tool, so those facts die at the protocol boundary.
- `src/_astro/src/components/game/outcome-banner.tsx` never renders `PreviewResult.stateChanged` or `changedSections` (`protocol.ts:1240-1248`); an unchanged state is only implied by silence.
- The fallback-schema audit already exists in code (`input-schema-fallbacks.ts:1892` `toolSchemaStatus`, `:1902` `schemaRolloutReport`, `:1937` `schemaRolloutComplete`) but is not projected to any dashboard surface.
- `src/_astro/src/game/language.ts:32-38` explains known codes and humanizes the rest, so an unclassified error can read as a plausible but invented sentence.
- The valid enum values and the array cap are not returned in rejection details, so the receipt cannot teach them.
- Rejections are not pinned: a refusal disappears with the dialog and leaves only a toast (`GameScreen.tsx:363-370`).

## Proposed UX

- **Tool card:** the tool in plain words, one line of purpose, a schema summary ("required 3 · optional 4 · closed fallback"), a badge when it is only `action`, and the allowed phases with a disabled state and reason.
- **Raw argument editor:** a key/value table with type hints, a paste box for a copied argument block, a duplicate-key warning naming the key and the winning value, and a "normalized arguments" preview underneath.
- **Validation receipt:** call identity (tool, day, phase, round), normalized arguments, a verdict chip (accepted, normalized, rejected, error), the code with a plain sentence, valid values when relevant, and a state line ("nothing was applied").
- **Mismatch list:** tools where the provider schema and the accepted arguments disagree, each with the exact key and a report button; persists until resolved.
- **Primary flow:** pick a tool → read its schema summary → send the smallest call → read the receipt → mutate one thing (missing key, alias pair, wrong type, bad enum, oversized list) → compare normalized input and verdict → file a mismatch if the schema disagreed.
- **Empty state:** "No odd input tried yet. Pick a tool and send its smallest possible call."

## Data and server needs

- Render `ToolView.inputSchemaGenerated` and `ToolView.phase` (`protocol.ts:602-614`); no new wire field is needed for the summary.
- Add `normalizedArgs`, `droppedKeys`, `coercions` and `enablingTool` to `ToolEnvelopeSummary` (`protocol.ts:1221`) from the dispatcher path (`dispatcher.ts:1283`).
- Return valid enum values and the array cap in the rejection `details`.
- Add a `mismatches` list to `SessionDetail` (`protocol.ts:1250`) or a desk view with `tool`, `key`, `providerSays`, `handlerAccepted`.
- Pin rejections until acknowledged with a server-side results list or a durable journal entry, not only the browser journal (`language.ts:80-153`).
- Expose the phase gate in the same words the game uses, and keep the fallback status from `toolSchemaStatus` (`input-schema-fallbacks.ts:1892`) available to the UI.
- Keep seeds redacted; raw arguments must not expose the run seed.

## Accessibility

- Keyboard path through the schema list and the raw editor; focus returns after a rejection.
- Status is icon + text + colour: accepted, normalized, rejected, error.
- The raw argument table is read by a screen reader as labelled rows, not a blob; the JSON editor has an accessible name and a described error.
- Reduced motion: no shake on rejection; the receipt appears with an outline.
- Codes are always paired with a sentence and, when relevant, the valid values.

## Player mental model and learnability

- **Prerequisites:** a form can be wrong, and a wrong form should be refused with a reason.
- **Likely misconception:** a rejection means the game is broken. The correction: the receipt shows the rule, the normalized input and the unchanged state.
- **First success:** send an alias pair and see one normalized key with a single effect.
- **Teaching order:** missing required → alias normalization → type and range → enum → size caps → phase → schema-versus-dispatch.
- **Safe practice:** Practice mode; odd inputs are read-only until deliberately dispatched, and nothing is applied on a rejection.

## Usability risks

- **A rejection is read as a bug** - prevention: the receipt states the rule and the next valid action; recovery: the journal keeps the code and the raw call.
- **A silent acceptance is missed** - prevention: every call is pinned with its verdict until acknowledged; recovery: the mismatch list keeps it.
- **The provider schema is trusted as the contract** - prevention: the comparison is a first-class view; recovery: the mismatch is filed with the exact key.
- **Trust risk: a coercion is invisible** - prevention: normalized arguments are always shown before the verdict; recovery: raw and normalized values sit side by side.

## Emotional experience and pacing

- **Before:** curiosity, a little glee at poking.
- **During:** fast, low-stakes attempts with immediate, readable answers.
- **After:** respect for a system that answers instead of crashing; a sober note when a call slips through.
- **Peak and ending:** the peak is a clean, well-worded rejection that teaches the schema; the ending is a short mismatch list, ideally empty. Remove smugness from a silent acceptance.

## Juice and feedback moments

- **Rejection** (level 2): the receipt settles with a lock chip, the code and the valid values; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Alias normalized** (level 1): the two keys collapse into one with a small label; reduced motion: instant; sound: none.
- **Mismatch found** (level 3): the row is held with an amber banner until acknowledged, never a reward; reduced motion: static banner; sound: none.
- **Sweep complete** (level 2): the summary counts accepted, normalized, rejected and errors; reduced motion: final counts; sound: none.

## Open questions

- Should the raw argument editor be a student surface at all, or an expert one?
- How much of the mismatch list should be shown before it is overwhelming?
- Is the lesson "the game is robust" or "schemas are contracts"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A tool with only `action` that needs more arguments is identified, not hidden.
- [ ] An alias pair resolves to one key and one effect, and the receipt shows it.
- [ ] Every rejection has a canonical code, a sentence and unchanged state.
- [ ] No malformed input crashes the session or applies half a change.
- [ ] A coercion or dropped duplicate key is shown, never silent.
- [ ] A schema-versus-dispatch mismatch is filed with the exact key.
- [ ] A phase-gated tool states its allowed phases in the same words the game uses.

## Core dependencies (out of scope)

- Argument schemas, fallback schemas and alias tables are tool-layer authority; the UI displays them and never invents keys.
- Validation and canonical error codes are dispatcher authority; the UI shows the verdict.
- Phase and availability gating is engine clock and registry behaviour; the UI reflects it.
- Envelope shapes are dispatcher authority; the UI narrows them as given.
- Any unclassifiable error stays an honest "unclassified" state rather than a UI guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `src/_astro/src/components/game/tool-index-dialog.tsx:86` never renders `ToolView.inputSchemaGenerated` or `ToolView.phase`, so a fallback schema and a tool's phase set are invisible in the Guided tool index.
  - `src/_astro/src/game/action-catalog.ts:1206-1218` derives inputs from the schema, but nothing summarizes required, optional or fallback keys, and nothing flags a tool that is only `action` when the handler needs more.
  - `src/_astro/src/components/game/action-dialog.tsx:410-445` `RawArgsEditor` is a JSON blob: no key/value rows, no type hints, no paste helper, no duplicate-key warning. A duplicate key collapses silently in `JSON.parse`.
  - `normalizeToolArgKeys` (`registry-types.ts:358`) mirrors aliases but deletes nothing (`registry-types.ts:364-380`), and the normalized record is never echoed; a student cannot see that `field_id` became `fieldId`.
  - `ToolEnvelopeSummary` (`protocol.ts:1221`) carries no normalized arguments, dropped keys, coercions or enabling tool, so those facts die at the protocol boundary.
  - `src/_astro/src/components/game/outcome-banner.tsx` never renders `PreviewResult.stateChanged` or `changedSections` (`protocol.ts:1240-1248`); an unchanged state is only implied by silence.
  - The fallback-schema audit already exists in code (`input-schema-fallbacks.ts:1892` `toolSchemaStatus`, `:1902` `schemaRolloutReport`, `:1937` `schemaRolloutComplete`) but is not projected to any dashboard surface.
  - `src/_astro/src/game/language.ts:32-38` explains known codes and humanizes the rest, so an unclassified error can read as a plausible but invented sentence.
  - The valid enum values and the array cap are not returned in rejection details, so the receipt cannot teach them.
  - Rejections are not pinned: a refusal disappears with the dialog and leaves only a toast (`GameScreen.tsx:363-370`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
