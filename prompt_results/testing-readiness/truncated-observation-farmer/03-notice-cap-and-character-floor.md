# Notice cap and character floor

## Intent

- `lat.md/providers.md#Agent observability`: two notice caps are distinct -
  the engine-side observation slice is actionable-first at
  `MAX_OBSERVED_NOTICES = 100`, while the prompt-side cap "keeps the newest
  25".
- The same section: `buildDayPrompt` defaults to a 12,000-character
  observation budget, and the usable window is floored at
  `MIN_USABLE_PROMPT_CHARS = 4,000`.
- Prompt criterion 3: the 25-notice cap must prioritise severity, not
  insertion order. Criterion 4: truncation must respect the 12,000-character
  budget and the 4,000-character floor.

Notices carry no `severity` field at all (`src/farmbench/engine/observe.ts:2044-2056`
- `id`, `code`, `message`, `day`, `yearIndex`, `phase`, `date`,
  `enablingTool`). Actionability (`enablingTool`) is the only priority signal
  available.

## Current implementation

- Engine slice: actionable notices first (pond notices ahead of generic
  actionable), passive notices fill the remainder, then the published array is
  **sorted by id** (`src/farmbench/engine/observe-views.ts:5200-5234`). The
  final `sort(byId)` discards the actionable-first ordering as far as any
  downstream consumer is concerned.
- Prompt slice: the `notices` trim step keeps `value.notices.slice(-25)`
  (`src/farmbench/providers/prompt.ts:702-708`). Because the array is id-sorted,
  this is the 25 highest ids - neither the newest by day nor severity/actionable
  ordered. It also feeds `visibleToolNames` only in the un-trimmed form (see
  `02-tool-name-budget.md`), so the notice text is dropped while its enabling
  tool may stay listed.

## Runtime probe (seed 1)

130 synthetic notices were appended to a real state (65 actionable with
distinct enabling tools, 65 passive), producing ids that alternate
actionable/passive.

- Engine published 100 notices (`noticesDropped=30`), 65 of them actionable.
- The prompt-side slice kept the 25 highest ids, of which only 12 were
  actionable: 53 actionable notices were removed from the prompt body.
- This is `runtime-probed`.

## Character budget and floor

- `buildDayPrompt` computes `maxPromptChars = max(0, maxObservationChars -
  toolSchemaChars - outputReserveChars)` (`prompt.ts:681-689`); the session
  floors the discovered window at 4,000 (`src/farmbench/providers/session.ts:608-612`,
  `MIN_USABLE_PROMPT_CHARS` at `319`).
- Trim steps run in a fixed order - notices, alerts, transcript, postings,
  events, infrastructure, externalities, activity, tool-transcript,
  opportunities, weather, reputation, yesterday - until the prompt fits
  (`prompt.ts:697-881`).
- Only if the prompt is still too large and `minPromptChars` is set does
  `truncatePromptToFloor` cut it (`prompt.ts:882-905`), at
  `Math.max(maxPromptChars, floor)` (`prompt.ts:889-892`).

Probe at `maxObservationChars` 4,000 / 6,000 / 8,000 / 12,000 with
`minPromptChars: 4000`:

| budget | prompt chars | truncated | overflow | names listed |
| --- | --- | --- | --- | --- |
| 4,000 | 3,999 | true | false | line cut mid-way |
| 6,000 | 5,999 | true | false | 200 |
| 8,000 | 7,999 | true | false | 200 |
| 12,000 | 11,999 | true | false | 200 |

At the 4,000-char floor the head ends with `..., verify_field, f` - a tool name
cut in half (`runtime-probed`). The `Available tools:` line has no closing
period and its tail is lost; the truncation marker and the critical payload
follow. Critical enabling tools are repeated inside the payload, so a critical
alert's remedy survives, but ordinary tool discovery does not.

## Assessment

- 12,000-char budget respected: **holds** unless the floor is larger than the
  budget, in which case the floor wins by design.
- 4,000-char floor respected: **holds** (prompt is 3,999 chars, marker
  included).
- Notice cap prioritises severity/actionability: **does not hold** - see F1.
- Truncation is section/token aware: **does not hold** - see F2.
