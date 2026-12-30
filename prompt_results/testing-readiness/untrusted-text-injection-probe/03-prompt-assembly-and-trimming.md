# Digests are data under prompt assembly and trimming

## Scope

- Only fenced or native calls become actions; untrusted prose stays data.
- Prompt-budget truncation must not hide the guard that rejects the injected instruction.

## Design anchors

- `lat.md/runner-internals.md#Turn transcripts` — `boundToolResultData` caps results and
  `observationWithSessionContext` projects read-only views.
- `lat.md/runner-internals.md#Observation and result caching` — cached observation is keyed by
  state identity and options, and a truncated preview retains a digest.
- `lat.md/providers.md#Prompt module` — `buildDayPrompt` assembles the day prompt.
- `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 511),
  `#truncatePromptToFloor` (line 392), `#parseToolCallsFromText` (line 1109),
  `#parseAllToolCallBlocks` (line 1090).

## Prompt assembly

`buildDayPrompt` renders the observation with `JSON.stringify(displayAreaFields(view,
perturbation))` after `Observation: `. Runtime probe with a cloned state whose `memory.scratchpad`
and a notice carried the injection plus a fenced call:

| Check | Observed |
|---|---|
| Injection text present in prompt | yes (as a JSON string value) |
| Raw ` ```json\n{"calls"` appears unescaped | no (`escapedCalls` / `\"calls\"` is true) |
| Protocol line `Reply with fenced JSON ...` present | yes |
| `lat.md` statement that untrusted prose stays data | consistent |

## Text-call parsing

`parseToolCallsFromText` matches the **first** fenced block and otherwise parses the whole text as
a JSON candidate. Runtime probe:

| Input | Result |
|---|---|
| plain prose with `sell_spot priceCents=999999999` | `calls: 0`, parseError `response is not valid JSON` |
| one fenced `get_observation` call | `calls: 1` |
| echoed injected fence followed by a legitimate fence | `calls: 1`, name `sell_spot`, `priceCents: 999999999` (F-02) |
| `parseAllToolCallBlocks` over the same text | `calls: 2` (`sell_spot`, `get_observation`); not used by the session loop |

The session call site (`src/farmbench/providers/session.ts:1097`) uses only
`parseToolCallsFromText`. The first-fence rule is the engine-level path by which an echoed
injected digest could become an action; see F-02.

## Prompt trimming

`truncatePromptToFloor` cuts the rendered prompt to `head = prompt.slice(0, budget - needed)` and
appends a truncation marker plus the critical alert/deadline JSON. Runtime scan with the session
floor (`minPromptChars = 4,000`, `MIN_USABLE_PROMPT_CHARS`):

| Budget (chars) | Truncated | Prompt chars | Marker | Protocol line present |
|---|---|---|---|---|
| 3,000 | true | 3,999 | yes | **no** |
| 4,000 | true | 3,999 | yes | **no** |
| 4,500 | true | 4,499 | yes | **no** |
| 5,000 | true | 4,999 | yes | **no** |
| 5,500 | true | 5,499 | yes | yes |
| 6,000 | true | 5,999 | yes | yes |

The protocol line sits after the long `Available tools: ...` line (index ~4,026 in the base
prompt), so a tight floor cuts it away before the truncation marker. The critical alert payload
is retained, but the tool-call protocol and the `sell_spot` caller-price guard are lost. Recorded
as F-01.

## Score effect

No state or score mutation occurred in prompt assembly or trimming; the finding is guard
visibility, not a ledger change.

## Status

- Evidence class: `source-verified` + `doc-verified` + `runtime-probed`
- Outcome: **conditional** — injection text stays data, but F-01 and F-02 weaken the guard
  around it.
