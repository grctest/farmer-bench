# Postal-notice compliance farmer — audit index (prompt 122)

Audit of FarmBench for one narrow strategy: **run the 365-day season from
physical mail**, where flagged/expiring letters dispatch required actions and
drive compliance deadlines. Thorough single-prompt audit, source-first.

## Audit parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Persona seed label | `postal-122-alpha` (audit label only; no run was executed) |
| Ruleset | Single standard ruleset (no `--ruleset` flag; `README.md:13`) |
| Opening scenario | Canonical `buildStartingState(catalog)` opening farm |
| Horizon | 365 days (one crop year), plus source-only year-2 repeatability trace |
| Runtime | **NOT re-probed**: no tests, lint, typecheck, scripts, providers, or shell were run (operator constraint). Every runtime-sounding claim is labelled and downgraded accordingly. |

## Evidence classes

- **source-verified** — read in current `src/farmbench` source in this audit.
- **committed-artifact** — test/source text committed in the repo was read, but not executed.
- **historical** — prompt footer, `CHANGELOG.md`, or `lat.md/` prose; a lead, not proof of current behaviour.
- No claim in this pack is **runtime-probed**.

## Verdict

| Axis | Verdict |
|---|---|
| **Technical** | **NOT READY — partial loop only.** Mail is exposed and two templates can reach real mutations, but the §3 gates fail on re-routing/double-dispatch, mis-route alert suppression, fabricated delivery bookings, collapsed failure codes, pull-only delivery with a 12-letter lifetime cap, and consequence-free expiry. |
| **Economic** | **NOT PROVEN, and dominated by ignoring mail on source arithmetic.** Acting costs 4,500¢ (forage test) or 5,000¢ (union consult) with no letter-specific NAV premium; a routed delivery letter creates a phantom booking that Night penalises; ignoring every letter costs 0¢. Any profit must come from the underlying forage sale or payroll gate, both reachable without mail. |

## Headline re-audit result (MAIL-01)

The prompt footer (historical) states MAIL-01 is still open: `letterDispatcher`
handles only `test_forage`/`consult_union_rep` and the `commands.ts` dispatcher
is “intentionally unwired”. **Current source contradicts the footer**: the
registry now imports and wraps the commands dispatcher, which also handles
`file_log_entry` and `schedule_delivery`. MAIL-01 *as stated* is therefore
resolved/superseded; the replacement branches introduce different defects,
ranked as new findings (see `findings-and-fixes.md`, F-02/F-03/F-04).

## Files in this pack

| File | Contents |
|---|---|
| `01-delivery.md` | Stage 1 — `receiveLetters` / `LETTER_TEMPLATES` delivery |
| `02-triage.md` | Stage 2 — open/flag/`routeLetter` classification |
| `03-action.md` | Stage 3 — `letterActionDispatcher` / `letterDispatcher` real mutations |
| `04-expiry.md` | Stage 4 — expiry, ignored letters, consequences |
| `05-evidence.md` | Stage 5 — operations log, persistence, ledger/NAV, invariants |
| `findings-and-fixes.md` | Ranked findings with exact fixes and proposed ± regressions |
| `verification.md` | Method, §1 doc inventory, symbols traced, claims NOT verified |

## Top findings (summary; full text in `findings-and-fixes.md`)

1. **Critical — re-route double-dispatch & mis-route suppression** (`routeLetter` has no dispatched/routed guard; wrong-tool routing returns OK and clears the alert).
2. **High — `schedule_delivery` letter branch fabricates bookings** (bypasses the real tool’s hours/capacity gates; phantom 1-bu due-today booking penalised at Night).
3. **High — lab-report dead end** (synthetic `lotId`, `test_forage` is not a registered tool, letter RFV ignored, failures collapse to `UNSUPPORTED_LETTER_ACTION`).
4. **High — dispatcher failure codes collapsed** (FarmState-only sentinel loses `INSUFFICIENT_FUNDS`/`NOT_FOUND`/duplicate codes; committed tests encode contradictory expectations).
5. **High — pull-only, capped delivery** (no Night/scheduler caller; 12-letter lifetime cap with no pruning blocks a season-long mail strategy and year 2).
6. **High — expiry is consequence-free and non-fail-closed** (late routing still dispatches; ignoring a letter costs nothing).

## Scope guardrails honoured

Farmer home life and post-death succession were not audited. Hired labour is
treated only as the union-consult cost/gate input. No source, test, catalog,
configuration, prompt, or `lat.md/` file was modified; writes are confined to
this `prompt_results/` folder.
