# Stage 8 - Evidence and settlement

Does `transcript.json` show the agent received, and acted on, the deadline/tool, or was it dropped from the prompt?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| `transcript.json` consumed by report tooling | Pass | `cli/commands/report.ts:25` |
| `transcript.json` consumed by timeline tooling | Pass | `cli/commands/timeline.ts:43-58` |
| Writer of `transcript.json` in `src/` | Not found by grep | - | source-verified (absence) |
| Per-attempt transcript entries recorded | Pass | `providers/session.ts#TranscriptEntry`; `dispatcher-transcript.ts:101-115` |
| Window evidence recorded | Pass | `session.ts:595-602` (`trimmedSections`, `droppedCriticalAlertIds`) |
| Fixed-seed artifact captured | No | runtime not re-probed | historical |

## Trace

- The session records a transcript entry per provider attempt with prompt fingerprint, chars, channel, usage, latency and error code, and carries window evidence (`trimmedSections`, dropped critical alert ids) into it (`session.ts:595-602,616-639`).
- `transcript.json` is read by the report and timeline commands; this audit did not find its writer in `src/farmbench` (it is produced by the run-persistence layer). It is therefore a real artifact contract, but the concrete busy-day file was not captured here.
- Whether the agent *acted* on the deadline is an economic/behavioural question that needs a live scripted run; not settled.
