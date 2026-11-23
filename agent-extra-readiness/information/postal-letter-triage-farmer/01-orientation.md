# Stage 1 — Orientation

## Question

Does `buildObservation` and the info-read tools surface delivered letters, their required actions, and the enabling tools an agent needs to act?

## Intended contract (docs)

`lat.md/information-programs.md#Physical letters and light triage` (lines 45–49) states that physical mail arrives on seeded postal days, is opened/flagged/routed without an inbox, that `receiveLetters` draws on the `mail.arrival` stream, that `openLetter`/`flagLetter`/`routeLetter` "record triage only — routing invokes an existing tool rather than writing a reply or extracting an obligation", that `lettersAlerts` feeds `buildObservation`, and that `manage_mail` dispatches receive/list/open/flag/route. `lat.md/tools.md#Observations` (lines 19–24) promises a compact view that grounds the agent before acting. `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) promises generated schemas expose real handler arguments.

## What works

- The seam is live and observable at all: `src/farmbench/engine/observe.ts#buildObservation:667` imports `lettersAlerts` at line 124 and spreads `...lettersAlerts(state)` into `allAlerts` at line 952. After receiving and advancing to day 5, the probe produced 5 alerts with ids `letters:LETTER-0-1-<n>` and messages `Unrouted letter: Forage test results` / `Unrouted letter: Feed additive offer` / `Unrouted letter: Request for operation records`.
- Severity escalates on due date: the day-1-arrived lab letter (`dueDay:4`) was `high` at day 5, the others `medium`. This is `letters.ts#lettersAlerts:322-330` working as documented.
- The `manage_mail` tool is reachable through the dispatcher: `invokeTool(session, 'manage_mail', {action:'receive'})` returned `ok:true` with the five arrivals; `list`, `open`, `flag`, `route` also returned `OK`.
- Enabling arguments are exposed: `input-schema-fallbacks.json` maps `manage_mail → ["action","count","letterId","letter_id","flagged","toolName","tool_name"]`, so a native tool caller can send real arguments. `lat.md/tool-domains.md#Schema fallbacks` holds here.
- `manage_mail open` returns the full `LETTER_TEMPLATES` entry (subject, body, `requiredAction`, reliability, dueDays) via `tools/registry/letters.ts:87`, so an agent that knows to call `open` can learn the required action.

## What is broken or missing for an AI agent

- **No letters view in the observation.** Probe `obs0.keys` lists 31 keys (fields, herds, workOrders, notices, opportunities, deadlines, cashFlow, readiness, …) and none is `letters`/`mail`. The only letter information is a generic alert line.
- **The alert hides the actionable payload.** Probe alert messages contain the subject only — no `requiredAction`, no `toolName`, no due-day text, no letter id in the message body (the id is only in the `id` field). An agent must call `manage_mail list`, then `manage_mail open` on each letter, to discover the action it is supposed to take.
- **`manage_mail list` is also incomplete.** Probe `list.data` returns id/arrivalDay/dueDay/subject/opened/flagged/routedTo but omits `requiredAction`, `reliability`, `body`, `routedTo`/`dispatched` detail. The triage contract is therefore two extra tool calls per letter deep.
- **No enabling tool is named for any required action.** `routeLetter` checks `toolName !== letter.requiredAction` (`letters.ts:249-255`) but neither the alert, the list, nor the observation ever tells the agent what the valid `toolName` is until it opens the letter — and for two templates the named tool does not exist (Stage 3).

## Fix

1. Add a bounded `letters` view to `src/farmbench/engine/observe.ts#buildObservation` carrying `{id, templateId, subject, requiredAction, dueDay, opened, flagged, routedTo, dispatched, enablingTool}` for arrived, unresolved letters, capped and sorted deterministically like the notice list.
2. Enrich `lettersAlerts` (`src/farmbench/engine/letters.ts:310-331`) messages to `Unrouted letter: <subject> — required: <requiredAction> (tool: <toolName>), due day <dueDay>` so a text-only agent can act from the alert alone.
3. Add `requiredAction`, `reliability`, and `dispatched` to the `manage_mail list` projection in `src/farmbench/tools/registry/letters.ts:65-73`.

## Evidence citations

`src/farmbench/engine/letters.ts#lettersAlerts:310-331`; `src/farmbench/engine/observe.ts#buildObservation:667`, `:952`; `src/farmbench/tools/registry/letters.ts:60-91`; `src/farmbench/tools/input-schema-fallbacks.json` (`manage_mail`); `--seed 1` probe fields `obs0.keys`, `obs1.letterAlerts`, `list.data`, `receive.arrivals`.
