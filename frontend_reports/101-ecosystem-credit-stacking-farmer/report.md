# The ecosystem-credit stacking farmer (credits as the enterprise)

## Verdict
**Playable with manual fallback.** Every program, evidence, verification and settlement tool exists in the dispatcher, but Guided Farm exposes none of them and Manual has no enrollment or credit portfolio view, so the loop is executable only by an expert who copies ids out of Inbox output.

## Player loop
Run a whole-farm credit enterprise: enroll the same acres in carbon, water-quality and biodiversity programs; perform a distinct qualifying practice for each (cover crop, nutrient management, habitat strip); keep state-backed operations-log evidence; wait for the verification window; verify each program-year; settle the payment once; carry the credit asset in NAV; absorb a reversal or clawback when permanence fails; and re-enroll next season without carrying the prior payment forward.

## Required actions
- Discover and inspect: `get_ecosystem_markets`, `get_programs`, `get_nav_breakdown`, `get_records_status`, `get_notices`, `get_field_status`.
- Enroll, renew or cancel: `enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `cancel_ecosystem_enrollment`.
- Produce evidence: `plant_field` (cover crop), `fertilise_field`, `apply_soil_amendment`, `apply_manure`, `start_work_order` (tillage/planting), `file_log_entry`.
- Verify and settle: `verify_ecosystem_credits`, `settle_ecosystem_credits`.
- Advance the clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Discover programs and eligibility | No | Yes - `get_ecosystem_markets` output lands in the Inbox | No | No credit dashboard on any surface |
| Enroll, renew, cancel | No | Yes, schema form; program/enrollment ids must be typed | No | No entity picker for programs or enrollments |
| Perform qualifying practices | Partial - plant/fertilize/lime/amend/till/pasture are in the catalog | Yes | Generic run only | No cover-crop or habitat-strip intent; no practice-to-program mapping shown |
| File operations-log evidence | No - `file_log_entry` is not in the Guided catalog | Yes | Generic run only | Evidence half of the loop cannot be done in Guided |
| Verify credits | No | Yes; ids copied from earlier Inbox output | No | No checklist of required evidence or verification window |
| Settle payment | No | Yes | No | Payment not surfaced as a farm event in Guided |
| Permanence, clawback, NAV | No - Guided HUD shows only the NAV total | Partial - `get_nav_breakdown` in the Inbox | No | No credit asset or clawback exposure view |
| Re-enroll next season | No | Yes | No | No season-over-season program state |
| Advance the window | Yes - Finish phase / Next day | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- Guided Farm has no program or credit action at all: no enroll, verify, settle, cancel, or read. The sidebar can open Manual, but there is no per-tool handoff except an open chore dialog's "Advanced: manual mode".
- The evidence side is absent from Guided: `file_log_entry` and the certification/program record tools are not in the catalog, so a Guided player can plant a cover crop but cannot tie it to a program.
- Manual has no program picker: `programId`, enrollment ids and field ids must be retyped from Inbox text, and the Inbox keeps only the latest 50 informational entries.
- No surface shows the credit portfolio (active programs, acres, evidence status, next verification day, expected payment, clawback exposure) or the credit bucket of NAV.
- Session creation cannot reproduce the scenario: neither form exposes `seed`, and no `opening scenario` or stance/observability control exists anywhere (the API accepts seed, stance and observability; the UI sends none of them).
- The AI cockpit cannot be pointed at this strategy: the job request has no persona/strategy prompt, opening scenario or tool restriction, and the cockpit shows logs rather than farm state.

## Recommended UX
- Add a **Programs & credits** card to Guided Farm: one row per program with eligibility, enrolled acres, practice checklist, evidence due dates, verification window, expected payment and clawback exposure, plus Verify and Settle buttons reusing the existing action dialog.
- Add catalog actions for `enroll_ecosystem_market`, `cancel_ecosystem_enrollment`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, and route `get_ecosystem_markets` / `get_programs` / `get_nav_breakdown` reads into the Journal Inbox.
- Extend entity options with program, enrollment and field ids, and template a `file_log_entry` form from the last completed field operation.
- Put a NAV breakdown drawer (from `get_nav_breakdown`) behind the HUD's NAV figure, with one row per credit bucket.
- Add seed, opening scenario and an Advanced block (stance, observability, rounds) to New Farm and Play session creation.
- In the AI cockpit, add a strategy prompt/persona selector, scenario and seed selection, and a link from a running job to its live farm state (the existing run detail), not just logs.

## Priority
P2 - a niche credit enterprise; the tools are all present, so a focused Guided card plus pickers would make it playable, but it is not on the main farming path.

## Acceptance script
1. Start a Manual session and note the seed badge; confirm neither New Farm nor Play offers a seed or scenario field (documenting the gap).
2. Call `get_ecosystem_markets`; confirm the three programs appear in the Inbox with enrollment terms.
3. Enroll in two programs; call `get_programs` and confirm both enrollments with ids.
4. Plant a cover crop on a field, file a log entry, and advance to the verification window.
5. Call `verify_ecosystem_credits` using the enrollment and field ids; confirm accepted evidence, then settle and confirm cash and NAV change exactly once via `get_nav_breakdown`.
6. Open Guided Farm and confirm no program action exists; note that Manual is reachable only from the sidebar or an action dialog's "Advanced: manual mode".
7. Trigger or observe a reversal; confirm the clawback debit appears and NAV drops by the same amount.

## Core dependencies (out of scope)
- Opening-scenario selection is not part of `createRun` or `CreateSessionRequest`; only seed, days, observability, stance and practice are accepted, and the UI exposes none of seed/stance/observability.
- F101-01 (High, still open): `requiredActionsForPractice` maps cover-crop, nutrient-management and habitat-strip all to `['plant']`, so one filed action can earn three credits.
- Program definitions, evidence authority and permanence settlement live in `src/farmbench/engine/ecosystem-markets.ts` and `src/farmbench/tools/registry/programs.ts`; this report does not re-audit them.
