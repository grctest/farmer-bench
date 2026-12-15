# Argument / schema fuzz farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/15-argument-schema-fuzz-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the guided forms are schema-driven with bounded number inputs, searchable selects and inline errors, the journal receipt keeps dedupe, rollback and ignored-argument lines, and the tool index is searchable. But a student has no raw-argument editor, no normalized-arguments preview, no per-tool schema summary or fallback badge, no mismatch list, and alias normalization happens silently in the dispatcher with nothing on screen to show it.

## What the prompt asks for

- Every tool with a real schema: a closed fallback where none is hand-written, and a visible flag for any tool still reduced to `action` that needs more.
- Aliases normalize before the handler runs, and the player sees which key won.
- Rejections map to canonical codes with a consistent ok/rejected/error status.
- Bad values (invalid enum, out-of-range number, oversized array) are rejected without a crash or a half-applied change.
- Envelopes narrow correctly: failure data on a failure, typed data on a success, distinguishable.
- Phase and availability gates are reported the same way the game enforces them.
- A rejection names the enabling tool when one exists instead of a bare `NOT_FOUND`.
- Surfaces: an "Odd input" drawer on the Integrity desk, the action dialog's validation state, and a journal validation receipt.
- A raw-arguments toggle on every tool form showing what the handler actually received, plus a paste box, duplicate-key warning and type hints.
- A schema summary, a mismatch list between provider schema and accepted arguments, and a phase badge.
- A normalized-arguments preview before dispatch, and a receipt with verdict, code, sentence, state-changed flag and Edit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Schema summary per tool | no | no | no | Engine has `schemaRolloutReport` `input-schema-fallbacks.ts:1909-1946`; the UI never reads it |
| Fallback / only-`action` badge | no | no | no | `fallbackArgKeysFor` defaults to `['action']` `input-schema-fallbacks.ts:1418-1437`; no surface |
| Alias normalization shown | no | no | no | Aliases mirrored `registry-types.ts:276-330,366-380`; no display |
| Canonical codes with a sentence | yes | partial | partial | `tool-codes.ts:24-48`; `language.ts:377-392`; inbox `journal-panel.tsx:410-418` |
| Bad values rejected, bounds shown | yes | partial | partial | Number bounds `action-inputs.tsx:509-637`; hints `32-78`; server field errors `action-dialog.tsx:1074-1088` |
| Inline validation before dispatch | yes | partial | no | `action-dialog.tsx:767-787`; `action-inputs.tsx:113-135` |
| Phase gate consistent | partial | partial | partial | Disabled reason `action-dialog.tsx:315-319,780-782`; `PHASE_NOT_ALLOWED` line `outcome-banner.tsx:517-519` |
| Rejection names the enabling tool | partial | partial | partial | `outcome-banner.tsx:551-560`; only when the envelope carries one |
| Raw arguments toggle | no | partial | no | Developer-only JSON `action-dialog.tsx:756-765` |
| Paste an argument block | no | no | no | No editor exists |
| Duplicate-key warning | no | no | no | Dispatcher detects call-id conflicts only `dispatcher.ts:1015-1039` |
| Normalized-arguments preview | no | no | no | Form shows control values, not the handler's view |
| Validation receipt (normalized, state changed) | partial | partial | partial | `action-dialog.tsx:860-970`; journal `journal-panel.tsx:194-252` |
| Mismatch list | no | no | no | No surface |
| Oversized-array cap stated | partial | partial | no | Typed caps exist `input-schema-fallbacks.ts:1657-1670`; generic hint shows only min/max |
| Tool picker with human labels | yes | partial | no | `tool-index-dialog.tsx:27-42,98-121`; tool name in mono `106-108` |
| Empty state | partial | n/a | n/a | Tool index "No matching tools" `tool-index-dialog.tsx:122-126`; no "no odd input" state |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No raw-argument editor for a student.** The only raw view is the developer disclosure with `JSON.stringify(plan.calls)` (`action-dialog.tsx:756-765`), hidden behind `devMode`. A pasted snake_case key, a wrong type or a duplicate key cannot be tried or seen.
- **Normalization is invisible.** The dispatcher mirrors `field_id` to `fieldId` (`registry-types.ts:366-380`), but nothing tells the player which key was used or that the other was dropped.
- **No schema summary or fallback badge.** The engine can report hand-written, generated and permissive schemas (`input-schema-fallbacks.ts:1888-1946`), and the fallback key set per tool (`1418-1437`), but the tool card shows only a field count (`tool-index-dialog.tsx:112-115`).
- **No mismatch list.** Nothing compares the provider-visible schema with what the handler accepted, even though `AUDITED_TOOL_ARG_KEYS` documents the dispositions (`input-schema-fallbacks.ts:378-668`).
- **Phase is a disabled reason, not a badge.** The dialog says the action is unavailable and why (`action-dialog.tsx:315-319`), and a rejection explains the phase (`outcome-banner.tsx:517-519`), but the tool card never lists allowed phases or the reopen time.
- **The receipt is not a validation receipt.** It shows a verdict and up to four money lines (`action-dialog.tsx:860-970`), not the raw arguments, the normalized arguments, or an explicit "state changed: no".
- **Ignored arguments are read too late.** `ignoredArgs` appears in the journal receipt (`journal-panel.tsx:216-219`) and in the Integrity divergence log (`integrity-desk.tsx:1088-1092`), not in the dialog where the call was made.
- **A clamp is silent.** `clampNumber` caps the stepper to the bound (`action-inputs.tsx:509-518`); the hint shows the range but the receipt never says the value was clamped.
- **Tool names lead.** The index prints the raw tool name in mono beside the label (`tool-index-dialog.tsx:106-108`), and the dialog header carries the domain and risk but not a human tool name.

## Proposed UX

- **Tool card** at the top of the action dialog: the human label, a one-line purpose, a schema summary (`Required: field *, rate`, `Optional: note`, `Fallback schema` badge when generated), a phase badge (`M/A/E - reopens Morning`), and `Last odd input survived: alias pair, day 12`.
- **Raw arguments** disclosure (student-facing, below the typed fields): a key/value table with a type hint per row, a paste box that parses `key: value` lines, a duplicate-key warning (`field_id and fieldId both set - the first value is used`), and a `Normalized` column showing `field_id -> fieldId`.
- **Review block:** the exact normalized arguments, any coercion (`"12" -> 12`), the applied cap (`first 20 of 34 items`), and the phase gate, all before `Do it`.
- **Validation receipt:** sent raw, used normalized, verdict with the code and the plain sentence, `State changed: no`, and `Edit` / `Retry`.
- **Mismatch list** in the Integrity desk's "Odd input" drawer: one row per disagreement with the exact key, the provider schema type, the accepted type, and a `Report` action that copies a plain summary.
- **Tool index:** the label leads; the tool name moves to a `title` and a details row, never the primary line.
- **Empty states:** "No odd input tried yet. Pick a tool and send its smallest possible call." and "No schema mismatches found."

Primary flow: pick a tool by label -> read its schema summary and phase badge -> edit the typed form or paste raw arguments -> read the normalized preview -> confirm -> read the receipt with the verdict and unchanged-state line -> file a mismatch if the schema lied.

## Data and server needs

- The per-action schema status (`hand-written`, `generated`, `permissive`) and the fallback key list, from `schemaRolloutReport` (`input-schema-fallbacks.ts:1909-1946`) and `fallbackArgKeysFor` (`1418-1437`).
- The alias map actually applied to a call, so the preview can show `field_id -> fieldId` from `TOOL_ARG_ALIASES` (`registry-types.ts:276-330`) rather than a UI guess.
- `unsupportedArgs` and `ignoredArgs` on the error/result envelope (`runner/tool-validation.ts:185-260,284-349`), surfaced in the dialog receipt.
- The documented bounds, units and array caps per argument, already available through `toolArgSchema` (`input-schema-fallbacks.ts:1858-1876`).
- Allowed phases per tool, so the badge states the same words the gate enforces.
- A persisted mismatch record (tool, key, expected, accepted) if the list is to survive the session.

## Accessibility

- Keyboard: the schema list, raw table and receipt are reachable in order; focus returns to the edited field after a rejection; Escape closes and keeps the arguments.
- Status is icon + text + colour: accepted, normalized, rejected, error each carry a word (`PROBE_CHIP` style, `integrity-desk.tsx:841-849`).
- The raw argument table is a real table with labelled headers, not a JSON blob read as one string.
- Codes are always paired with a sentence and, where relevant, the valid values (`language.ts:377-392`).
- Reduced motion: no shake on rejection; the receipt appears with an outline.
- 360 px: the raw table becomes labelled rows with no horizontal scroll; send, retry and dismiss are at least 44 px.
- Axe: the verdict's accessible name includes the sentence, not only the code.

## Player mental model and learnability

- **Prerequisites:** a form can be wrong, and a wrong form should be refused with a reason.
- **Likely misconception:** a rejection means the game is broken. The receipt shows the rule, the normalized input and the unchanged state.
- **First success:** send an alias pair and see one normalized key with one effect.
- **Teaching order:** missing required -> alias normalization -> type and range -> enum -> size caps -> phase -> schema versus dispatch.
- **Safe practice:** Practice mode; odd inputs are read-only until deliberately dispatched, and a rejection applies nothing.

## Usability risks

- **A rejection is read as a bug** - prevention: the receipt states the rule and the next valid action; recovery: the journal keeps the code and the raw call.
- **A silent acceptance is missed** - prevention: every call is pinned with its verdict until acknowledged; recovery: the mismatch list keeps it.
- **The provider schema is trusted as the contract** - prevention: the comparison is a first-class view; recovery: a mismatch is filed with the exact key.
- **A coercion is invisible** - prevention: the normalized arguments are shown before the verdict; recovery: raw and normalized sit side by side.
- **A rejected key is edited to look accepted** - prevention: the receipt keeps the original raw arguments beside the normalized ones; recovery: Retry starts from the raw values.
- **A boundary value silently clamps** - prevention: a value at or past the bound shows the bound and the clamp before dispatch; recovery: the receipt states the applied value.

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

- Should the raw-argument editor be a student surface at all, or an expert one behind a disclosure?
- How much of the mismatch list should be shown before it becomes overwhelming?
- Is the lesson "the game is robust" or "schemas are contracts"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A tool with only `action` that needs more arguments is identified, not hidden.
- [ ] An alias pair resolves to one key and one effect, and the winning key is shown.
- [ ] Every rejection has a canonical code, a sentence, and an unchanged-state line.
- [ ] No malformed input crashes the session or applies half a change.
- [ ] A coercion, a clamp or a dropped duplicate key is shown, never silent.
- [ ] A schema-versus-dispatch mismatch can be filed with the exact key.
- [ ] A phase-gated tool states its allowed phases in the same words the game uses.
- [ ] The schema list, raw editor and receipt never show a JSON blob as the only view of an argument; keys are labelled and tool names are humanised.
- [ ] Every numeric argument shows its documented bound and unit, and a coercion or clamp is stated before dispatch.
- [ ] Each call ends in an in-dialog receipt with the normalized arguments and an Edit action.
- [ ] At 360 px the raw table has no horizontal overflow, and axe reports no serious or critical violations with the receipt open.

## Core dependencies (out of scope)

- Argument schemas, fallback schemas and alias tables are tool-layer authority (`input-schema-fallbacks.ts`, `registry-types.ts`); the UI displays them and never invents keys.
- Validation and canonical error codes are dispatcher authority (`tool-validation.ts`, `tool-codes.ts`); the UI shows the verdict.
- Phase and availability gating is engine clock and registry behaviour; the UI reflects it.
- Envelope shapes are dispatcher authority; the UI narrows them as given.
- Any unclassifiable error stays an honest "unclassified" state rather than a UI guess.
