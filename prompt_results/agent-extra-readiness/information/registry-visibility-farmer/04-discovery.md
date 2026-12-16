# Stage 4 — Discovery

Question: does the agent's `Available tools:` line and native schemas list exactly the callable tools?

## What works

- `src/farmbench/providers/prompt.ts#visibleToolNames` (line 321) is fed by `availableTools(session)` (dispatcher line 1719) - the same session-level set dispatch uses - and `buildDayPrompt` writes the `Available tools:` line (line 644) plus native schemas from the same set (line 652, `exportToolSchemas`/`providerToolsForSession`).
- `availableTools` caches names by state identity and phase (`toolNameCache`), with optional cache verification, and keeps read-only tools plus `reflect` discoverable after bankruptcy while mutations are blocked.
- Info tools are front-loaded in the 200-name slice via `INFORMATION_DOMAIN_TOOL_NAMES`.

## What is broken or missing

- The list is not exactly the callable set: at night, mutation tools with phase `'*'` are listed but blocked (F1). Also the text line is capped at `MAX_PROMPT_TOOL_NAMES = 200` while native schemas carry the full surface; a text-only model cannot discover tools beyond the cap (F3).

## Evidence

- Source-verified: `prompt.ts` lines 321–330, 640–660; `dispatcher.ts` lines 1719–1747.
