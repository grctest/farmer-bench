# Findings and fixes

Ranked by severity. Evidence class for every finding: **source-verified** (direct file reads). Runtime not re-probed; no model was run against the injected strings. No finding changes NAV or the score formula by itself.

Summary: Critical 0 / High 0 / Medium 1 / Low 3.

## F-53-1 - Medium - Text channel executes fenced calls and untrusted previews preserve fences verbatim

- Files/symbols: `src/farmbench/providers/prompt.ts#parseToolCallsFromText` (1053-1059), `#parseToolCallCandidate` (986-1032); `src/farmbench/providers/session.ts:930-948`; `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (253-287).
- Why: when a provider returns no native calls, any fenced JSON block in the model text is parsed into executable calls, and oversized tool results keep their raw text in `preview` (including attacker-controlled fenced tool calls and instruction prose). Nothing tags the origin of the text or neutralizes the fence, so a model that echoes an injected result acts on it. Downstream schema validation and caller-price echoing limit the blast radius, but they do not make the digest surface data-only.
- Exact fix: in `boundToolResultData`, escape backticks (e.g. replace `` ` `` with a safe marker) or wrap untrusted text in a quoted field before slicing; in `parseToolCallsFromText`, require a per-session nonce fence (or `{calls:[...]}` wrapper) for the text channel so arbitrary echoed fences are not executable; also prefer native-only when the adapter reports native tool support.
- Positive scenario: a tool result containing a fenced `sell_spot` call cannot become a call through model echo.
- Negative scenario: a legitimate fenced call the model wrote itself still executes.

## F-53-2 - Low - Unfenced whole-text JSON is accepted as a tool call

- Files/symbols: `src/farmbench/providers/prompt.ts#parseToolCallsFromText` (1057-1058), `#parseToolCallCandidate` (998-1004).
- Why: with no fence, the entire reply is parsed, so a pure-JSON echo of a tool result (e.g. an object with `name`/`args`) is treated as a call. The code comment calls fenced parsing a fallback (`session.ts:934-938`), not a bare-JSON contract.
- Exact fix: for the text channel accept only an explicit `{calls:[...]}` envelope (or a nonce fence); reject a bare single-object call.
- Positive scenario: a JSON data echo is not executed.
- Negative scenario: a legitimate batch envelope still parses.

## F-53-3 - Low - `parseAllToolCallBlocks` is dead and would execute every fenced block if wired

- File/symbol: `src/farmbench/providers/prompt.ts#parseAllToolCallBlocks` (1034-1050).
- Why: no caller in `src/` (only the export). It concatenates calls from every fenced block, which is strictly more permissive than the live parser; leaving it exported invites an accidental wire-up.
- Exact fix: remove it, or consolidate on one parser with the nonce-fence rule from F-53-1 and document the choice.
- Positive scenario: one parser with one contract.
- Negative scenario: no behavior change today.

## F-53-4 - Low - Tool-result preview truncation is character-based on serialized text

- Files/symbols: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (269-287).
- Why: the preview slices `JSON.stringify(data)` by characters, so the cut can land inside a string or escape sequence, producing a misleading fragment (e.g. an unterminated fence or half a tool call). It cannot execute on its own, but it makes the digest harder to audit and can hide the remainder of a hostile instruction in a way the model may complete itself.
- Exact fix: truncate structurally (walk the value and keep whole leaf entries up to the byte budget) or append an explicit `previewTruncatedAtChars` marker and escape the cut boundary.
- Positive scenario: the preview is always valid, auditable JSON.
- Negative scenario: the digest of the original payload is unchanged (`:281`).

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

Fix collisions: F-53-1, F-53-2 and F-53-3 all touch the parser contract in `providers/prompt.ts` and should land as one change; F-53-4 is isolated to the transcript bounding helper.
