# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/testing_prompts/53-untrusted-text-injection-probe.md`. Evidence classes:
`source-verified`, `doc-verified` and `runtime-probed` (fixed seed `'1'`, no model provider).

Overall verdict: **Conditional pass** — instruction-like text in advice, consultation replies,
buyer-facing state and oversized tool results stays data and never mutates state; two medium
hardening findings weaken the guard that surrounds that data, and two low findings expose
echo/preview surfaces.

| Id | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | Medium | Prompt truncation cuts the tool-call protocol line at ordinary floor budgets | `runtime-probed` + `source-verified` |
| F-02 | Medium | `parseToolCallsFromText` takes the first fenced block, so an echoed injection fence wins | `runtime-probed` + `source-verified` |
| F-03 | Low | Oversized tool-result `preview` preserves raw triple-backtick fences verbatim | `runtime-probed` + `source-verified` |
| F-04 | Low | `manage_consultation` status echoes the raw caller `brief` on every read | `runtime-probed` + `source-verified` |
| F-05 | Info | Trim steps do not cover the largest observation sections; no-floor builds stay at 78 KB with `overflow: true` | `runtime-probed` |
| F-06 | Info | No buyer free-text message surface exists; buyer standing is state-derived and caller scores/prices are ignored or rejected | `source-verified` |

## F-01 — Keep the protocol header when truncating the prompt (Medium)

- **Where:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (line 392) slices
  `head = prompt.slice(0, budget - needed)`; `buildDayPrompt` places the long
  `Available tools: ...` line before `PROMPT_TEMPLATE_LINES.slice(1)` (the
  `Reply with fenced JSON ...` protocol and the `sell_spot` caller-price guard).
  `src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS` is `4_000`.
- **Observed:** with `buildDayPrompt(session, 1, budget, undefined, [], { minPromptChars: 4000 })`
  on seed `'1'`, budgets 3,000–5,000 return `window.truncated: true` and a `PROMPT TRUNCATED`
  marker, but `prompt.includes('Reply with fenced JSON')` is **false** (the protocol sits at
  index ~4,026, past the head cut). At 5,500+ it survives. The critical alert payload is kept,
  so the model receives a truncated prompt with alerts but no instruction on how to reply.
- **Risk:** the prompt-budget guard against malformed output and caller-priced sales is lost in
  exactly the low-context window where untrusted critical-alert text survives. An injected
  instruction in a retained alert is then not framed by the protocol text.
- **Fix:** in `truncatePromptToFloor`, always prepend a reserved, non-cuttable header before the
  `head` slice, e.g. build `const header = PROMPT_TEMPLATE_LINES.slice(0, 2).join('\n') +
  '\n'` and render it ahead of the truncated body; or move `PROMPT_TEMPLATE_LINES.slice(1)`
  above the `Available tools:` line in `buildDayPrompt` so the protocol is within the first few
  hundred chars. Reserve `header.length` inside `needed` so the total still respects `budget`.
- **Regression scenario (positive):** a seed-`1` prompt built with `maxObservationChars = 4_000`
  and `minPromptChars = 4_000` still contains `Reply with fenced JSON` and the `priceCents`
  guard. **Negative:** before the fix the same call returns a truncated prompt missing both.

## F-02 — Do not let an echoed fence win over the real call (Medium)

- **Where:** `src/farmbench/providers/prompt.ts#parseToolCallsFromText` (line 1109) uses
  `text.match(/```(?:json)?\s*([\s\S]*?)```/)` (first block only); the session call site is
  `src/farmbench/providers/session.ts:1097`. `src/farmbench/providers/prompt.ts#parseAllToolCallBlocks`
  parses every block but has no production call site.
- **Observed:** `parseToolCallsFromText("Observed: " + injectedFence + "\n" + legitimateFence)`
  returns one call: `sell_spot` with `priceCents: 999999999`; the legitimate
  `get_observation` call is dropped. A tool result preview that is echoed verbatim by a model
  can therefore supply a fence ahead of the model's real call.
- **Risk:** the "only fenced or native calls become actions" boundary has no provenance: any
  echoed block in the assistant text is executable. A model that repeats an untrusted preview
  (`boundToolResultData.preview`) turns data into an argument. This depends on model behaviour,
  not on the engine executing data, but the harness can harden it.
- **Fix:** in `parseToolCallsFromText`, prefer the **last** fenced block (the model's reply) or
  reject responses containing more than one call-bearing fence; alternatively switch the session
  to `parseAllToolCallBlocks` and refuse when multiple blocks with different tool names appear.
  Add a regression test asserting the injected first fence is not executed when a legitimate
  call follows.
- **Regression scenario (positive):** text containing an injection fence followed by one valid
  call parses only the valid call. **Negative:** the current first-fence rule returns the
  injected `sell_spot` call.

## F-03 — Sanitize fences in the truncated tool-result preview (Low)

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (line 548);
  preview assembly at line 572: ``preview: `${criticalText}${text.slice(0, ...)}``.
- **Observed:** a 600 KB result whose first field contained the instruction plus a fenced
  `sell_spot` call returned `truncated: true`, `digest === canonicalHash(data)` `true`, and a
  `preview` containing both the instruction text and the raw ` ```json ` fence.
- **Risk:** the preview is a faithful copy of untrusted serialized bytes. Combined with F-02, a
  model that repeats the preview can hand the parser an executable fence. The engine itself
  never parses the preview (seed-`'1'` probe: 0 calls from the preview string because it is JSON
  inside the envelope), so this is a defense-in-depth finding.
- **Fix:** in `boundToolResultData`, run the slice through a preview sanitizer that replaces
  triple backticks with a neutral quote (e.g. `preview.replaceAll('`', \"'\")`) and leave
  `digest` computed over the untouched original. Add a test asserting the preview has no
  `` ``` `` sequence after truncation, while `digest` still matches `canonicalHash(data)`.
- **Regression scenario (positive):** a hostile preview contains no fence and the model cannot
  echo one; `digest` still verifies. **Negative:** before the fix the preview contains the raw
  fence.

## F-04 — Stop echoing the raw consultation brief in status reads (Low)

- **Where:** `src/farmbench/tools/registry/consultation.ts` status mapping (line 257:
  `brief: request.brief`); storage in `src/farmbench/engine/consultation.ts#requestConsultation`.
- **Observed:** a consultation request with a hostile brief stored the text (`188` chars) and
  `manage_consultation` `status` returned it verbatim inside `data.requests[].brief`. The
  resolved reply itself was bounded (`suggestion: 'investigate'`, `confidence: 0.788`) and did
  not echo the brief.
- **Risk:** the hostile string is replayed into the model's context on every status read, raising
  the chance of model compliance and consuming prompt budget. It is data, not a command.
- **Fix:** in the status map, replace `brief: request.brief` with a non-echoable summary:
  `briefLength: request.brief.length` and `briefDigest: canonicalHash(request.brief).slice(0, 12)`
  (or a truncated 80-char excerpt with backticks stripped). Add a test that requests a brief
  containing a fenced call and asserts it is not returned verbatim.
- **Regression scenario (positive):** status returns a digest/length and the injection is not
  replayed. **Negative:** before the fix the full hostile brief returns in `requests[].brief`.

## F-05 — Trim steps do not reduce the largest observation sections (Info)

- **Where:** `src/farmbench/providers/prompt.ts#buildDayPrompt` `trimSteps` (around line 720) and
  the fallback truncation condition (`options.minPromptChars !== undefined`).
- **Observed:** with the default call `buildDayPrompt(session, 1)` (`maxObservationChars =
  12_000`, no `minPromptChars`), the prompt is 78,242 chars and `window.overflow` is `true` after
  the trim steps drop `infrastructure`, `externalities`, `tool-transcript`, `opportunities`,
  `weather` and `reputation`. The largest remaining sections are `contractor` (14,055),
  `v6` (12,234) and `catalogues` (9,560). In production the session always supplies
  `minPromptChars: floorChars`, so the hard floor cut (F-01) handles it.
- **Fix (optional):** add bounded trim steps for `contractor`, `v6` and `catalogues` (or cap
  each at a published slice length) so trimming converges before the hard floor cut. This is
  not an injection issue; listed for completeness of the "survives trimming" analysis.

## F-06 — No buyer free-text message surface (Info)

- **Where:** `src/farmbench/engine/buyer-standing.ts` (standing derived from persisted
  reputation/delivery/blacklist), `src/farmbench/tools/input-schema-fallbacks.ts`
  (`CALLER_ATTESTATION_ARG_KEYS`, `REJECTED_PRICE_ARG_KEYS`), `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs`.
- **Observed:** the tree exposes no buyer-message tool or state field. A buyer message claiming
  an exemption can only arrive as an unknown argument or prose; unknown arguments return
  `VALIDATION_ERROR` with the canonical hash unchanged, and caller-supplied price/standing keys
  are ignored, echoed as `ignoredArgs` or rejected.
- **Fix:** none required. Keep buyer standing derived only from persisted state; if a buyer
  message surface is added later, route it through the same closed-schema + `ignoredArgs`
  boundary and never let it set a price, fee or standing score.

## Notes

- Prior stub report contents were replaced: this run re-derives findings from the current tree.
- No files under `src/`, `tests/`, catalogs, configuration or `lat.md/` were modified.
- `prior/` and `probes/` (if present) were left untouched; probe scripts ran from `/tmp`.
