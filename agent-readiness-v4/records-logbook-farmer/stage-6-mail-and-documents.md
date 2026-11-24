# Stage 6 — Mail and documents

Letters should route to real tools and program documents should close properly.

## Intended behavior

`lat.md/information-programs#Physical letters` describes letters routed to actionable tools and program document closure.

## What works now (source-verified)

- `receiveLetters`, `openLetter`, `flagLetter` and `routeLetter` (`src/farmbench/engine/letters.ts`) are real state mutations; `manage_mail` dispatches (v3 probe-confirmed).
- `close_program_documents` is wired (`src/farmbench/tools/registry/programs.ts:929-931`, post-v3 fix).

## What is broken or missing now

- **RL-9:** `letterDispatchRequest`/`routeLetter` (`src/farmbench/engine/letters.ts:302,332,342`) still record intent only — no dispatcher callback is injected, so a `matchesRequired:true` route dispatches nothing.

## Exact fixes

1. Inject a dispatcher callback from the tool context and give each template concrete state-derived args (e.g. `records_request` → the due operation and field id).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
