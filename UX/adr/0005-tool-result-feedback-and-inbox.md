# ADR 0005: Tool result feedback and the human inbox

- Status: accepted
- Date: 2026-12-08

## Context

Tool results reached neither the AI prompt nor a durable human surface. The prompt transcript carried only tool names and error codes, and the dashboard inbox lived in server memory. A human could call an informational tool, advance the phase, and never see the answer.

## Decision

- `runProviderDay` keeps a bounded, redacted summary of the previous dispatched batch and passes it into the next prompt: tool name, result code, reason or message, and enabling tool when present.
- The dispatcher normalizes `ignoredArgs` to one array shape and passes validation-derived ignored arguments into the failure envelope.
- Positive informational result codes are classified as successes without changing the accepted-code set used for control flow.
- Every read-only tool result is captured into a session inbox with extracted text, primitive details, and a bounded raw payload.
- The inbox is written to `inbox.json` in the run directory before archive sealing and restored on recovery. Dismissed entry ids persist in browser storage.
- Entity selection in the play UI narrows the tool browser to tools whose schema accepts the selected entity.

## Consequences

- The model sees feedback from its last batch instead of only state changes.
- Inbox evidence survives a server restart and a resumed session.
- Prompt text changes, so prompt-parity baselines need regeneration; engine state hashes do not change.
- Inbox entries are bounded; the raw payload is deliberately capped and can be truncated.
