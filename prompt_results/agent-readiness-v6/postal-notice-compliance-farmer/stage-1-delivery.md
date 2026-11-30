# Stage 1 — Delivery

`receiveLetters` creates state-bound letters from `LETTER_TEMPLATES` on seeded `mail.arrival` days with arrival, due and expiry dates. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `manage_mail action:receive` (registry/letters.ts:77-126) |
| Reachable | Pass | opt-in tool; no hidden state needed |
| Executed | Pass | `receiveLetters:216-292` appends bounded letters with derived ids |
| Effective | Pass | arrival/due/expiry and `lotId`/`testedValueRfv` for lab reports |
| Observable | Pass | receive response lists arrivals; `lettersAlerts` |
| Settled/durable | Pass | letters persisted on state seam; `assertLettersState` invariant |
| Repeatable | Pass | `MAX_LETTERS`/`MAX_LETTERS_PER_BATCH`, seeded draws |

## Complete trace

- **Public tool / schema:** `manage_mail` (order 92.1, domain `observe`, phase `M/A/E`) `action: receive`, optional `count` (1..5 default 3).
- **Registration / predicate:** `lettersToolEntries` (registry/letters.ts:75) → `TOOL_REGISTRY` (registry.ts:140); `providerVisibleTools` / `exportToolSchemas`; `validateToolArgs` + `normalizeToolArgKeys` then `invokeTool`.
- **Handler:** `registry/letters.ts:109-126` calls `receiveLetters(state, seed, count)`.
- **Engine mutation:** `letters.ts#receiveLetters:216-292` draws template/arrival from `mail.arrival` stream, builds `LetterRecord` with `id LETTER-<year>-<day>-<index>`, `dueDay = arrivalDay + template.dueDays`, expiry equal to due day.
- **Scheduler / Night:** delivery is agent-triggered (opt-in), not a Night caller; documented as opt-in in `lat.md/information-programs.md#Physical letters and light triage`.
- **Persisted state / invariants:** `state.extendedSystems.letters`; `engine/state/invariants-extra.ts#assertLettersState`.
- **Observation / alert:** `lettersAlerts:440-464` publishes due/overdue with enabling tool `manage_mail`.
- **Ledger / NAV:** none at delivery; actions may cause ledger effects later.
- **Source symbols:** `letters.ts#LETTER_TEMPLATES:22`, `#receiveLetters:216`; `registry/letters.ts:109`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `letterDispatcher`, `engine/commands.ts#letterActionDispatcher`, `LETTER_TEMPLATES`, `routeLetter`, `fileOperationsLog`. Historical stage analysis above is retained.
