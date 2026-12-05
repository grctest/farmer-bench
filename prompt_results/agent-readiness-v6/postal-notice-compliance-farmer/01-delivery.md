# Stage 1 — Delivery (`receiveLetters`, `LETTER_TEMPLATES`)

**Stage verdict: PARTIAL — letters exist and are state-bound, but delivery is pull-only, caller-seeded, and lifetime-capped. Not “arrives on documented postal days” in any scheduler sense.**

All claims are **source-verified** unless marked historical/committed-artifact. Runtime was not re-probed.

## Evidence matrix

| Gate / trace element | Public tool / action + exact schema | Registration & availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_mail` `action:"receive"`, optional `count` (integer ≥1). Schema at `src/farmbench/tools/registry/letters.ts:45-58`: `action, verb, letterId, letter_id, toolName, tool_name, count, flagged`; `additionalProperties:false`; **no `required`, no action enum, no `maximum` for count** | `lettersToolEntries` spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:68,146`); not a placeholder → `providerVisibleTools`/`exportToolSchemas` include it (`registry.ts:771-772,837`); phase `M/A/E`, domain `observe`, no `available`/`prerequisite` predicate → passes `availableToolsForState` (`registry.ts:745-763`) in M/A/E | `letters.ts:71-88` → `receiveLetters(state, seed, count)` (`engine/letters.ts:216-292`); seed = invocation-context seed else literal `'farmbench'` (`registry/letters.ts:68-69`); dispatcher supplies run seed on the provider path (**source-verified**: `runner/dispatcher.ts:673,1589` pass `session.run.seed`) | **None.** Grep over `src/farmbench/engine` and `src/farmbench/runner` finds `receiveLetters` only at its definition and in the `manage_mail` handler. No tick, scheduler, or Night system calls it | `state.extendedSystems.letters.letters[]` via `withLetters` (`letters.ts:199-210`); cap `MAX_LETTERS=12`, batch cap `MAX_LETTERS_PER_BATCH=5` (`:81-84`); `assertLettersState` validates cap/unique ids/template/due ordering (`invariants-extra.ts:1646-1673`), called by hub (`invariants.ts:145`) | `receive` returns `{count, arrivals:[{id,day,subject}]}` only (`registry/letters.ts:78-85`); future letters are invisible to `lettersAlerts` until `arrivalDay` (`letters.ts:443-448`) | None at receive time; no posting, no NAV change | `receiveLetters`, `LETTER_TEMPLATES` (`engine/letters.ts:22-63,216`) | source-verified |

## Complete trace

1. **Templates (closed set of 5)** — `LETTER_TEMPLATES` (`engine/letters.ts:22-63`):
   `lab_report`→`test_forage` (dueDays = `FORAGE_TEST_TURNAROUND_DAYS` = 3, `forage-constants.ts:4`),
   `supplier_flyer`→`none` (10d), `union_notice`→`consult_union_rep` (5d),
   `records_request`→`file_log_entry` (6d), `delivery_confirmation`→`schedule_delivery` (3d).
   Each carries `label/subject/body/reliability/dueDays`. `isLetterTemplateId` is the closed-vocabulary guard (`:87-89`), re-used by invariants.
2. **Generation** — `receiveLetters(state, seed, count=3)` (`:216-292`):
   - Rejects non-finite / `<1` (after floor) counts with `VALIDATION_ERROR` (`:221-223`).
   - **Whole-batch cap failure**: if `existing.length + min(5, floor(count)) > 12`, returns `RECORD_CAP_EXCEEDED` and mints nothing (`:225-228`). There is no pruning/eviction path anywhere in `letters.ts` (no delete/expire-sweep function exists in the file).
   - Per index: template drawn on the `mail.arrival` stream keyed by seed/day/`template`/index (`:232-238`); arrival drawn on a phase coordinate (`rngPhaseCoordinate(yearIndex, phase, 'letters', templateId)`, `:240-246`) as `arrivalDay = min(365, clock.day + floor(draw*7))` (today … +6 days, `:247`).
   - `dueDay = min(365, arrivalDay + template.dueDays)`; `expiresDay = dueDay`, `expiresYearIndex = arrivalYearIndex` — **same-year truncation** (`:248,276-277`), unlike `addInfoDays` which wraps years (`info-state.ts:307-316`).
   - Only `lab_report` gets state-bound fields: `lotId` = first forage lot id else synthetic `` `FORAGE-LOT-${yearIndex}-${day}` `` and `testedValueRfv` 140–200 from the arrival stream (`:249-269`). Other templates get no lot/target binding at all.
   - Letter id: `` `LETTER-${yearIndex}-${day}-${existing.length+index}` `` (`:271`). Ids are unique while the list only grows (invariant-checked), but a second same-day batch re-draws with batch-local indices 0..n−1, so templates/arrivals can duplicate earlier same-day letters under new ids.
   - Engine result `data.letter` is only the **last** minted letter (`:290`); the tool layer re-maps the whole list into `arrivals` (`registry/letters.ts:80-84`), so providers are not harmed, but direct engine callers are.
3. **No automatic arrival.** Nothing in engine/runner calls `receiveLetters` except `manage_mail receive`. Letters therefore do not “arrive on documented days” by themselves: the agent must poll `receive` (minting future-dated letters), then poll `list`, then wait for `arrivalDay` before `openLetter` stops returning `PREREQUISITE` (`letters.ts:306-312`). A mail-driven season needs an out-of-band polling discipline the prompt strategy does not get from the engine.
4. **Season-long exhaustion.** Because routed/expired letters are never pruned and `MAX_LETTERS=12`, an agent can receive at most 12 letters **ever** in a run (e.g. 5+5+2, then `RECORD_CAP_EXCEEDED` forever). Year 2 inherits the same list (no rollover clearing was found in `letters.ts` or `engine/scheduler/carry-over.ts` —grep: no `letters` hits there), so a second season cannot be mail-driven once the cap is hit. This alone fails the §3 “Repeatable” gate for a whole-season strategy.
5. **Year-end truncation.** A letter received on day 363 can arrive day 365 with `expiresDay=365` — a zero-day response window — and is stale on day 1 of the next year (`letterFresh`/`infoNotExpired`, `letters.ts:124-130`, `info-state.ts:324-332`). Invariants only require `dueDay >= arrivalDay` within 1..365 (`invariants-extra.ts:1661-1664`); they do not require a positive window.

## Committed-artifact notes (read, not run)

- `tests/unit/engine/letters.test.ts:74-108` pins determinism, batch bounds, and late-year capping (arrival/due ≤365) — consistent with the source above.
- `tests/unit/engine/letters.test.ts:193-206` pins that a `lab_report` carries a non-empty `lotId` string and `testedValueRfv > 0` even though the fallback lot id need not exist (see `03-action.md`).

## Stage defects feeding findings

- D-1 Pull-only delivery; no scheduler/Night caller → **F-05**.
- D-2 Lifetime cap 12, no pruning → **F-05**.
- D-3 Same-day duplicate draws; last-letter-only engine result → Low (F-10).
- D-4 Same-year expiry truncation at year-end → **F-06** (with `04-expiry.md`).
