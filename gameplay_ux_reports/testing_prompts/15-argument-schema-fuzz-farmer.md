# Argument / schema fuzz - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/15-argument-schema-fuzz-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported - the "answers with a sentence" half is now real.** The current Guided dialog shows a curated field set with units, bounds and hints (`src/_astro/src/game/action-fields.ts:14-31,53-60`), and - notably - normalizes aliases before rendering: "crop, cropId and crop_id are one field, so an alias never renders twice" (`action-fields.ts:8-12`, `FAMILY_ALIASES` `:38-48`). Preview runs on a copy before commit and says "nothing is committed until you confirm" (`action-dialog.tsx:428,516-520`), Escape with a discard guard and focus-on-first-field are wired (`:262-285`), and the receipt is an `aria-live="polite"` itemized `ToolReceipt` (`:984-1065`). Ignored arguments are projected and shown as "the farm ignored: …" (`GameScreen.tsx:545-552`) and as `ignored: <name>` badges (`PlayScreen.tsx:690-692`), with `ignoredArgs` carried through `language.ts:1115-1221`. What is missing is the deliberate fuzz surface: no raw key/value editor with a paste box and duplicate-key warning, no schema-vs-dispatch comparison view, no canonical-code-per-check table, and no "unknown enum / oversized array / wrong type" receipts naming valid values and caps. A normal player never sees a raw schema today - which is correct for Guided Farm - so the remaining gaps are expert-view and rejection-quality issues, not core learnability defects.

## What the prompt asks for

- Every tool has a real schema; tools without one use a closed fallback; tools reduced to just `action` that need arguments are identified.
- Aliases normalize before the handler runs, so a copied key is not a validation failure.
- Rejections map to canonical codes with consistent ok/rejected/error status across tools.
- Bad values (invalid enum, out of range, oversized array) are rejected without crashing or half-applying.
- Envelopes narrow correctly: failed calls carry failure data, successful calls typed data, distinguishably.
- Phase and availability are reported the same way the game enforces them.
- A rejection names the enabling tool instead of a bare `NOT_FOUND`.
- Surfaces: schema summary, raw argument editor with paste and duplicate warning, validation receipt, mismatch list, phase badge, empty state.
- Controls: searchable tool list with human labels, key/value table with type hints, boundary numbers with shown min/max, no JSON blob as the only view.
- Every call ends in an in-dialog receipt with normalized arguments and an Edit action; 360 px and axe-clean.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but generic or expert-only; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Curated per-action schemas with required/optional fields | yes | partial | no | `action-fields.ts:317-437` required/optional per action; `schema-form.tsx:126-146,816-874` required sets |
| Alias spellings normalize to one field | yes | partial | no | `action-fields.ts:8-12,38-60` `argFamily` + `FAMILY_ALIASES` |
| Units, bounds, defaults and hints on inputs | yes | partial | no | `action-fields.ts:14-31` `unit/min/max/step/defaultValue`; `schema-form.tsx:444` `step` |
| Preview before commit, no state change | yes | partial | no | `action-dialog.tsx:428,516-520`; "Review runs it on a copy first" `:428` |
| Escape guard and focus on first field | yes | yes | no | `action-dialog.tsx:262-285` |
| Canonical codes explained in a sentence | partial | partial | no | `language.ts:7-...` `CODE_TEXT`; `explainCode` `:1064-1079` splits `code:value:band` |
| Ignored arguments shown, not silent | partial | partial | no | `GameScreen.tsx:545-552`; `PlayScreen.tsx:690-692`; `language.ts:1115-1221` |
| Rejection keeps form input and is preserved | partial | partial | no | `action-dialog.tsx:262-271` discard guard; `dirty` check `:256-261`; no explicit "Retry resubmits" |
| Envelope failure/success narrowing | partial | partial | partial | `language.ts:1115-1221` reads code, message and ignoredArgs from records; no typed UI split |
| Phase/availability stated with a reason | yes | partial | no | `action-dialog.tsx:368-371` `action.reason`; `lease-renewal-wizard.tsx:273-362` disabled offers with `title={reason}` |
| Raw key/value editor with paste and duplicate warning | no | partial | no | No raw editor surface; curated forms only (`action-fields.ts:4-13`) |
| Schema-vs-dispatch mismatch list | no | no | no | No comparison view; ignored-arg badges are the nearest signal (`PlayScreen.tsx:690-692`) |
| Tools reduced to `action` identified | partial | partial | no | `action-fields.ts:355,386` mark `required: ['action']`; no "fallback in use" badge |
| Empty state / in-dialog Edit action | partial | no | no | "No preview was returned; nothing has changed yet" `action-dialog.tsx:520`; no Edit button on the receipt (`984-1065`) |

## Gaps

- **No deliberate fuzz surface.** The Guided dialog is curated by design (`action-fields.ts:4-13` says a schema alone cannot say which fields a chore needs). There is no paste box, key/value table with type hints, or duplicate-key warning, so the prompt's "odd input" exploration is not a player action here.
- **No schema-versus-dispatch comparison.** The client can show ignored arguments (`GameScreen.tsx:545-552`) but has no first-class view comparing what the provider schema advertised with what the handler accepted, and no "file mismatch" action.
- **No per-check rejection table.** `explainCode` (`language.ts:1064-1079`) falls back to word-splitting for unknown codes, and canonical `CODE_TEXT` entries exist for many cases (`:7-...`), but there is no "valid values are … / cap is 20 / min 0 max 60" table tied to the offending field.
- **The receipt has no Edit/Retry.** `action-dialog.tsx:984-1065` itemizes the call and shows before/after hashes, but the only recovery is the dialog's existing dirty-state guard (`:256-271`); there is no explicit "Retry from raw values" or "Edit".
- **Tool labels are curated, not humanised generically.** `action-catalog.ts:2296-2297` falls back to `kind: 'list'` with "Comma-separated values" and `:2489-2491` says "Enter a comma-separated list" when no curated option exists - the prompt's "no JSON blob as the only view" is mostly met, but generic specialists still read raw.
- **Fallback status is invisible.** Some entries have only `required: ['action']` (`action-fields.ts:355,386`); no badge tells a student that a closed fallback schema is in use.
- **A disabled option with no reason is possible in the wizard.** `insurance-claim-wizard.tsx:88` omits `onConfirm` when no action matches without a reason line; `action-dialog.tsx:368-371` shows the correct pattern.
- **Envelope typing is a data concern.** `language.ts:1115-1221` reads fields defensively from records; a typed success/failure split is a server contract the UI cannot invent.

## Proposed UX

Keep the curated Guided dialog; put the fuzz tools in a clearly labelled expert drawer inside the Integrity desk, not on the player path.

- **Schema summary (expert drawer):** one row per tool with human label, required keys, optional keys and a `fallback` badge when no curated field set exists (`action-fields.ts:355,386`); searchable by human label, engine id only in a title attribute.
- **Raw argument editor (expert only):** a key/value table with type hint per row, a paste box for a copied argument block, and a duplicate-key warning that says "Two keys mean the same thing (`fieldId` and `field_id`). One value was used: the first." - reusing `argFamily` (`action-fields.ts:53-60`) so the UI agrees with the normalization the handler will do.
- **Boundary control:** numeric inputs show the documented min/max as text and reject an out-of-range value before dispatch (`action-fields.ts:22-25` already carries min/max/step; `schema-form.tsx:444` renders step).
- **Deal before commitment:** the confirm face lists the normalized arguments, any coercion and the cap that applies; the preview already runs on a copy (`action-dialog.tsx:428`), so this is a presentation addition, not a new dispatch path.
- **Validation receipt** kept until dismissed: verdict (`accepted | normalized | rejected | error`), code sentence from `explainCode` (`language.ts:1064-1079`), normalized versus raw values side by side, and an unchanged-state line from the before/after hashes (`action-dialog.tsx:1012-1026`); add `Edit` and `Retry` buttons.
- **Mismatch list:** tools where the provider schema and accepted arguments disagree, each with the exact key in farm language and a report action; pin unresolved mismatches in the Integrity findings store (`integrity-desk.tsx:1153-1224`).
- **Phase badge:** allowed phases in the same words the game uses, with a disabled state and `action.reason` (`action-dialog.tsx:368-371`).
- **Empty state:** "No odd input tried yet. Pick a tool and send its smallest possible call."

Primary flow: choose a labelled tool → inspect its schema → send the smallest call → read the normalized receipt → compare with the provider schema → file a mismatch.

## Data and server needs

- A tool schema projection with required/optional keys, fallback status and human labels; `action-fields.ts` is a client curation table, not the provider contract.
- A normalization witness: which alias was used, which value won, and any coercion - so the receipt can show "sent vs used" rather than infer it.
- Canonical code plus valid values and bounds on rejection, so the UI can print "Wind speed must be a number between 0 and 60" from data rather than hard-coded copy.
- A typed envelope (failure data vs typed success data) from the dispatcher; `language.ts:1115-1221` currently narrows defensively.
- A phase-gate field per tool in the same vocabulary the UI renders.
- A `stateChanged` or always-present `stateHashBefore` so "rejection changed nothing" is provable (`action-dialog.tsx:1012-1026` has hashes when both sides are published).
- Redaction: tool names and JSON keys humanised on player surfaces; the raw id may appear only in a title or expert disclosure.

## Accessibility

- Keyboard path through the schema list and raw editor; focus returns to the offending field after a rejection (`action-dialog.tsx:282-285` focuses `[data-field]`).
- Status is icon + text + colour: accepted, normalized, rejected, error; the verdict's accessible name includes the sentence, not just the code (`language.ts:1064-1079`).
- The raw argument table is labelled rows readable by a screen reader, never a JSON blob; `schema-form.tsx:274-284` shows the required `*` with a text label.
- Reduced motion: no shake on rejection; the receipt appears with an outline. `juiceClass('manual','attention')` is level 1 and evidence is level 0 (`juice.ts:11-33`), so a fuzz drawer stays quiet.
- Codes always sit beside a sentence and, where relevant, the valid values.
- At 360 px the raw table becomes labelled rows without horizontal scroll; send, retry and dismiss controls are 44 px; axe-clean with the receipt open.

## Player mental model and learnability

- **Prerequisites:** a form can be wrong, and a wrong form should be refused with a reason.
- **Likely misconception:** a rejection means the game is broken. Correction: the receipt shows the rule, the normalized input and unchanged state.
- **First success:** send an alias pair and see one normalized key with a single effect - already supported by `argFamily` (`action-fields.ts:8-12`).
- **Teaching order:** missing required → alias normalization → type and range → enum → size caps → phase → schema-versus-dispatch.
- **Safe practice:** Practice mode; a preview is a dry run on a copy (`action-dialog.tsx:428`) and a rejection applies nothing.

## Usability risks

- **A rejection is read as a bug** - prevention: the receipt states the rule and next valid action from `explainCode` (`language.ts:1064-1079`); recovery: the journal keeps code and raw call.
- **A silent acceptance is missed** - prevention: pin every call with its verdict until acknowledged; recovery: the mismatch list keeps it (`integrity-desk.tsx:1153-1224`).
- **The provider schema is trusted as the contract** - prevention: make the comparison a first-class view; recovery: file the mismatch with the exact key.
- **A coercion is invisible** - prevention: show normalized arguments before the verdict; recovery: raw and normalized values sit side by side on the receipt.
- **A rejected key is edited to look accepted** - prevention: keep the original raw arguments beside the normalized ones; recovery: Retry starts from raw values.
- **A boundary value silently clamps** - prevention: show the bound and clamp before dispatch (`action-fields.ts:22-25`); recovery: the receipt states the applied value.
- **A disabled option hides why** - prevention: use `action.reason` (`action-dialog.tsx:368-371`) and the disabled-offer `title` pattern (`lease-renewal-wizard.tsx:273-362`); recovery: the enabling action is named.

## Emotional experience and pacing

- **Before:** curiosity, a little glee at poking a sturdy fence.
- **During:** fast, low-stakes attempts with immediate readable answers; the preview is calm and level 1.
- **After:** respect for a system that answers instead of crashing; a sober note when a call slips through.
- **Peak and ending:** the peak is a clean, well-worded rejection that teaches the schema; the ending is a short mismatch list, ideally empty. Remove smugness from a silent acceptance.

## Juice and feedback moments

- **Rejection** (level 2): the receipt settles with a lock chip, code and valid values; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Alias normalized** (level 1): two keys collapse into one with a small label (`action-fields.ts:8-12` already does the collapsing); reduced motion: instant; sound: none.
- **Mismatch found** (level 3, earned finding): the row is held with an amber banner until acknowledged, never a reward; reduced motion: static banner; sound: none.
- **Sweep complete** (level 2): counts of accepted, normalized, rejected and errors; reduced motion: final counts; sound: none.

## Open questions

- Should the raw argument editor be a student surface at all, or an expert-only drawer as proposed?
- How much of the mismatch list can be shown before it becomes overwhelming rather than instructive?
- Is the lesson "the game is robust" or "schemas are contracts" - and does that change who sees the raw table?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Alias spellings resolve to one field and one effect (`action-fields.ts:8-12,38-60`).
- [ ] A fallback/tool-with-only-`action` is identified, not hidden.
- [ ] Every rejection has a canonical code, a sentence and unchanged state.
- [ ] No malformed input crashes the session or applies half a change.
- [ ] A coercion or dropped duplicate key is shown, never silent (`GameScreen.tsx:545-552`).
- [ ] A schema-versus-dispatch mismatch is filed with the exact key.
- [ ] A phase-gated tool states its allowed phases in the words the game uses.
- [ ] No JSON blob is the only view of an argument; keys are labelled and tools humanised.
- [ ] Every numeric argument shows its bound and unit, and a clamp is stated before dispatch.
- [ ] Each call ends in an in-dialog receipt with normalized arguments and an Edit action.
- [ ] At 360 px the raw table has no horizontal overflow and axe is clean with the receipt open.

## Core dependencies (out of scope)

- Argument schemas, fallback schemas and alias tables are tool-layer authority; the UI displays them and a canonical alias table must be served, not guessed (`action-fields.ts:38-60` is a client curation).
- Validation and canonical error codes are dispatcher authority (`language.ts:7-...` only explains them).
- Phase and availability gating is engine clock and registry behaviour; the UI reflects it (`action-dialog.tsx:368-371`).
- Envelope shapes are dispatcher authority; `language.ts:1115-1221` narrows them as given.
- A normalization/coercion witness and a schema-versus-dispatch comparison are server needs; without them the raw editor and mismatch list cannot be built as UI-only changes.
