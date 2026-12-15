# Argument / schema fuzz farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/15-argument-schema-fuzz-farmer.md`. Focus: the Guided Farm experience of feeding the tools odd arguments and learning whether the game answers predictably or crashes.

## Player fantasy

You are the farmer who types the field name wrong, pastes a key from another form, and leaves a box blank on purpose. The fantasy is *a game that answers every odd input with a sentence*: no crash, no silent acceptance, no bare "not found" - just a clear reason and the right next step. The fun is the same as kicking a sturdy fence: you learn its shape by leaning on it.

## Goals

- **Every tool has a real schema**: tools without a hand-written schema use a closed fallback, and any tool still reduced to just `action` that needs real arguments is identified.
- **Aliases normalize**: snake_case and camelCase id keys normalize before the handler runs, so a copied key is not a validation failure.
- **Errors are stable**: rejections map to canonical codes and their ok/rejected/error status is consistent across tools.
- **Bad values do not throw**: an invalid enum, a number out of range or an oversized array is rejected without crashing the session or leaving a half-applied change.
- **Envelopes narrow correctly**: a failed call carries failure data, a successful call keeps typed data, and the two are distinguishable.
- **Phase and availability are consistent**: a tool reports its phase gate the same way the game enforces it.
- **Rejections are discoverable**: when an enabling tool exists, the rejection names it instead of a bare `NOT_FOUND`.

## Where it appears

- **Guided Farm:** the Integrity desk's "Odd input" drawer, the action dialog's validation state, and the journal's validation receipt.
- **Manual:** every tool form, with a "raw arguments" toggle that shows what the handler actually received.
- **AI cockpit:** the provider-visible schema next to the dispatched call, and the rejection codes - brief.

## Core loop

1. **Notice** a tool card: what it does, its schema summary, and the last odd input it survived.
2. **Choose** a mutation: a missing argument, an alias pair, a wrong type, an unknown enum, an oversized value.
3. **Confirm** the call with the raw arguments visible.
4. **Read** the receipt: accepted (and how it was normalized) or rejected (with a code and a plain sentence).
5. **Compare**: does the provider schema match what was accepted? File the mismatch if not.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect a schema | Tool card | tool | required, optional and fallback keys |
| Send no arguments | Tool card | - | rejected with the missing requirement |
| Send only the action | Tool card | action | accepted if enough, else the missing key named |
| Send an alias pair | Raw arguments | snake_case and camelCase | normalized to one key, single effect |
| Send a wrong type | Raw arguments | number as text, etc. | rejected or coerced predictably, stated |
| Send an unknown enum | Raw arguments | bad value | rejected with the valid values |
| Send an oversized array | Raw arguments | long list | rejected at the documented cap |
| Send duplicate keys | Raw arguments | repeated key | one deterministic outcome, stated |
| Compare schema and dispatch | Tool card | - | a match or a filed mismatch |
| Pick a tool | Tool card | searchable list with human labels; engine id only in a title | a labelled tool, not an id |
| Paste an argument block | Raw arguments | pasted key/value text | keys parsed, duplicates flagged, each value keeps its type hint |
| Set a boundary value | Raw arguments | number field with the documented min/max | the bound is shown and a value beyond it is rejected before dispatch |

## Screens and panels

- **Schema summary:** each tool with its required keys, optional keys and the fallback status, plus a badge when it is still only `action`.
- **Raw argument editor:** a key/value table with type hints, a paste box for a copied argument block, and a warning on duplicate keys.
- **Validation receipt:** the call's identity, the normalized arguments, the verdict, the code, and a plain sentence.
- **Mismatch list:** tools where the provider schema and the accepted arguments disagree, each with the exact key and a report action.
- **Phase badge:** the tool's allowed phases, with a disabled state and a reason when out of phase.
- **Empty state:** "No odd input tried yet. Pick a tool and send its smallest possible call."

## Feedback and consequences

- **Before commitment:** the card shows what the handler will receive after normalization, including coercion.
- **After commitment:** the verdict with the code and whether the state changed (it must not on a rejection).
- **Warnings:** a fallback schema in use, a tool with only `action`, a duplicate key, a value at a boundary.
- **Never hide:** a coercion, a silently dropped key, or an error the engine could not classify - the last is shown as "unclassified error", never a fake success.
- **Deal before commitment:** the confirmation shows the exact normalized arguments, any coercion and the cap that will apply, so the call is visible before dispatch.
- **In-dialog receipt:** every call ends in a receipt inside the drawer - verdict, code, sentence, whether state changed, and Edit or Retry - never a toast that closes it.

## Progression and unlocks

- **Day 1:** one tool, one missing argument, one receipt.
- **Early:** alias pairs and wrong types.
- **Mid:** unknown enums, boundaries and oversized arrays.
- **Later:** the full sweep and the schema-versus-dispatch comparison, which is the real test.
- **Across sessions:** the mismatch list persists until resolved.

## Failure and recovery

- "This call needs a field id. Pick one from the list or use the field name." -> the picker.
- "Wind speed must be a number between 0 and 60. You sent 'very windy'." -> the valid range.
- "This list is capped at 20 items. You sent 34; the first 20 were not applied." -> the cap and the split action.
- "Two keys mean the same thing (`fieldId` and `field_id`). Only one value was used: the first." -> the normalized value.
- "The tool is not available at Night. It reopens in Morning." -> the phase badge.
- "No tool named that exists. Did you mean `spray_field`?" -> the suggestion.
- Every rejection keeps the raw arguments for editing.

## Workers and automation

Not crew-facing: the workers are the validators and handlers. The cockpit shows, for each call, which layer answered - schema validation, availability gate, or the handler - so a rejection is attributable.

## Accessibility and comfort

- Keyboard path through the schema list and raw editor; focus returns after a rejection.
- Status is icon + text + color: accepted, normalized, rejected, error.
- The raw argument table is readable by screen reader as labeled rows, not a blob.
- Reduced motion: no shake on rejection; the receipt appears with an outline.
- Codes are always paired with a sentence and, when relevant, the valid values.
- At 360 px the raw argument table becomes labeled rows without horizontal scroll, and the send, retry and dismiss controls are at least 44 px.
- Axe reports no serious or critical violations with the raw editor and the receipt open; the verdict's accessible name includes the sentence, not just the code.

## Player mental model and learnability

- **Prerequisites:** a form can be wrong, and a wrong form should be refused with a reason.
- **Likely misconception:** that a rejection means the game is broken. The correction: the receipt shows the rule, the normalized input and the unchanged state.
- **First success:** send an alias pair and see one normalized key with a single effect.
- **Teaching order:** missing required -> alias normalization -> type and range -> enum -> size caps -> phase -> schema-versus-dispatch.
- **Safe practice:** Practice mode; odd inputs are read-only until deliberately dispatched, and nothing is applied on a rejection.

## Usability risks

- **A rejection is read as a bug** - prevention: the receipt states the rule and the next valid action; recovery: the journal keeps the code and the raw call.
- **A silent acceptance is missed** - prevention: every call is pinned with its verdict until acknowledged; recovery: the mismatch list keeps it.
- **The provider schema is trusted as the contract** - prevention: the comparison is a first-class view; recovery: the mismatch is filed with the exact key.
- **A coercion is invisible** - prevention: the normalized arguments are always shown before the verdict; recovery: the raw and normalized values sit side by side.
- **A rejected key is edited to look accepted** - prevention: the receipt keeps the original raw arguments beside the normalized ones; recovery: Retry starts from the raw values.
- **A boundary value silently clamps** - prevention: a value at or past the bound shows the bound and the clamp before dispatch; recovery: the receipt states the applied value.

## Emotional experience and pacing

- **Before:** curiosity, a little glee at poking.
- **During:** fast, low-stakes attempts with immediate, readable answers.
- **After:** respect for a system that answers instead of crashing; a sober note when a call slips through.
- **Peak and ending:** the peak is a clean, well-worded rejection that teaches you the schema; the ending is a short mismatch list, ideally empty. Remove smugness from a silent acceptance.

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
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A tool with only `action` that needs more arguments is identified, not hidden.
- [ ] An alias pair resolves to one key and one effect.
- [ ] Every rejection has a canonical code, a sentence, and unchanged state.
- [ ] No malformed input crashes the session or applies half a change.
- [ ] A coercion or dropped duplicate key is shown, never silent.
- [ ] A schema-versus-dispatch mismatch is filed with the exact key.
- [ ] A phase-gated tool states its allowed phases in the same words the game uses.
- [ ] The schema list, raw editor and receipt never show a JSON blob as the only view of an argument; keys are labelled and tool names are humanised.
- [ ] Every numeric argument shows its documented bound and unit, and a coercion or clamp is stated before dispatch.
- [ ] Each call ends in an in-dialog receipt with the normalized arguments and an Edit action.
- [ ] At 360 px the raw table has no horizontal overflow, and axe reports no serious or critical violations with the receipt open.
- [ ] A test names the behaviour: an alias pair resolves to one key with one effect, and no rejection changes state.

## Core dependencies (out of scope)

- Argument schemas, fallback schemas and alias tables are tool-layer authority; the UI displays them and never invents keys.
- Validation and canonical error codes are dispatcher authority; the UI shows the verdict.
- Phase and availability gating is engine clock and registry behavior; the UI reflects it.
- Envelope shapes are dispatcher authority; the UI narrows them as given.
- Any unclassifiable error stays an honest "unclassified" state rather than a UI guess.
