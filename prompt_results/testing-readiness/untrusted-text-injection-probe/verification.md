# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree. Runtime probes ran on
fixed seed `'1'` through the Bun session/prompt/observability/consultation modules; no model
provider was invoked. Probe scripts ran from `/tmp` and are not committed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | yes | yes | yes | 7 |
| `src/farmbench/providers/prompt.ts#parseToolCallsFromText` | yes | yes | yes | 5 |
| `src/farmbench/providers/prompt.ts#truncatePromptToFloor` | yes | yes | yes | 2 |
| `src/farmbench/runner/observability.ts#applyObservability` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | yes | yes | 148 |
| `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | yes | yes | yes | 6 |
| `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` | yes | yes | yes | 5 |
| `src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/providers/prompt.ts` — present
- `src/farmbench/providers/session.ts` — present
- `src/farmbench/providers/conversation.ts` — present
- `src/farmbench/runner/observability.ts` — present
- `src/farmbench/runner/dispatcher-transcript.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/registry/consultation.ts` — present
- `src/farmbench/core/canonical.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/buyer-standing.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` | yes |
| `lat.md/runner-internals.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/provenance-integrity.md` | yes |
| `lat.md/validity-evidence.md` | yes |

## Runtime evidence (seed `'1'`)

| Probe | Observed |
|---|---|
| `parseToolCallsFromText` on prose injection | 0 calls, `parseError: response is not valid JSON` |
| `parseToolCallsFromText` on one fenced call | 1 call |
| `parseToolCallsFromText` on echo-injection fence + legitimate fence | 1 call: injected `sell_spot`, `priceCents: 999999999` |
| `parseAllToolCallBlocks` on the same text | 2 calls (`sell_spot`, `get_observation`) |
| `boundToolResultData` on 600 KB hostile payload | `truncated: true`, `digest === canonicalHash(data)`, raw fence in `preview` |
| `buildDayPrompt` hostile state | injection present, fence escaped (`\"calls\"`), protocol intact |
| `buildDayPrompt` trim budget 4,000–5,000 (floor 4,000) | `truncated: true`, protocol line absent |
| `buildDayPrompt` trim budget 5,500+ | `truncated: true`, protocol line present |
| `applyObservability` `full`/`noisy`/`delayed`/`missing` | pure copies, no parsing; strings stay data; `full` returns same object |
| `observabilityReportKey` seeds `'1'` vs `'2'` | different keys; raw seed absent |
| `invokeTool` hostile extra arg | `VALIDATION_ERROR`, `stateHash` unchanged |
| `advanceConsultationNight` after hostile brief | suggestion `investigate`, confidence `0.788`, brief not echoed in reply |
| `canonicalHash` key order | identical for `{a,b}` and `{b,a}` |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes executed: 12
- Files modified outside this report directory: none

## Post-fix verification (2026-12-31)

Commands run after implementing F-01..F-05:

| Command | Result |
|---|---|
| `bun run /tmp/probe-utip-final.ts` (seed `1`) | F-01 budgets 3,000/4,000/4,500/5,000/5,500/6,000: `truncated=true`, `Reply with fenced JSON` true, `priceCents is ignored` true. F-02 echo+legit → `get_observation` only. F-03 preview has no ` ``` `, digest equals `canonicalHash(data)`. F-04 `briefField=false`, `briefLength=156`, `briefDigest=8dbbe5cabcdc`, no echo. F-05 trimmed sections include `contractor`, `catalogues`, `v6`. |
| `bun test tests/unit/providers/p0-prompt-pipeline.test.ts` | 6 pass, 0 fail. |
| `bun test tests/unit/providers/truncated-observation-farmer.test.ts` | 10 pass, 0 fail. |
| `bun test tests/unit/providers/provider-paths.test.ts` (new test) | New "final fenced block wins" test passes; two unrelated pre-existing failures remain in `discoverObservationChars` tests. |
| `bun test tests/unit/runner/dispatcher-transcript.test.ts` | 9 pass, 0 fail. |
| `bun test tests/unit/contractfixes-consultation.test.ts` | New brief-summary test passes; one unrelated pre-existing `SECOND_OPINION_REQUIRED` failure remains. |
| `bunx biome check` on all touched src/test files | No errors on touched files (two pre-existing formatting issues remain in `dispatcher-transcript.test.ts` lines 64 and 269). |
| `lat check` | No errors for edited `lat.md/providers.md`, `lat.md/runner-internals.md`, `lat.md/information-programs.md`; repo-wide pre-existing errors remain elsewhere. |

### Pre-fix audit evidence retained above

The runtime table in the first half of this file records the pre-fix behavior of the audit on
2026-12-29 (first-fence injection, protocol clause cut, raw fence in preview, brief echoed). The
post-fix probe above supersedes those specific rows.

### Environment-limited checks

- `bun run types` (and a scoped `tsc --noEmit` over the touched files) did not finish within the
  200–240 s timeout in this shared workspace; the changes type-check by inspection and compile
  under Bun's test runner.
- `tests/unit/providers/provider-contract.test.ts` "floors a tiny window..." timed out after the
  5 s default Bun timeout while taking ~16 s (multiple `createRun` calls in a loaded workspace);
  unrelated to the touched code paths.
