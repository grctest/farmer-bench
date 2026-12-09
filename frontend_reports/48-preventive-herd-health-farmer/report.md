# The preventive herd-health farmer

## Verdict
**Playable with manual fallback.** Guided Farm can read a herd, run a paid diagnostic and treat it, but scheduling the health programme, vaccinating through husbandry tasks, reading health status and protecting the vaccine cold chain are Manual-only.

## Player loop
- Read task schedules, due/overdue work, programme coverage, care ages, fridge state, disease and quarantine status.
- Schedule the health programme by interval and keep it current.
- Run diagnostics when due, route vaccinations properly, and keep the vaccine fridge cold through power outages.
- Watch coverage and disease introduction; quarantine and gate sales on withdrawal.
- Reconcile veterinary costs against disease, quarantine, blocked sales, herd value and NAV.

## Required actions
- Read: `get_herd_health_status`, `get_herd_status`, `get_observation`.
- Schedule: `schedule_health_programme kind=...`.
- Diagnose: `run_herd_diagnostic kind=...`.
- Vaccinate: `husbandry_task task=vaccinate`, `manage_livestock action=call_vet`.
- Cold chain and power: `get_herd_status`, `repair_infrastructure_asset`, `manage_shop`-style power reads.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Health status, due tasks, fridge | No | Yes - read tools, output in Inbox | Generic run only | No programme calendar |
| Schedule the programme | No | Yes - herd picker plus kind/task fields | Generic run only | No interval editor or due preview |
| Run a diagnostic | Yes - "Run a herd diagnostic" | Yes | Generic run only | Due gating and noisy results are not explained |
| Vaccinate / call vet | Partial - "Treat a herd" is treatment, not vaccination | Yes - `husbandry_task task=vaccinate`, `call_vet` | Generic run only | Guided lacks the vaccination route |
| Cold chain and power | No | Partial - herd status read; power asset ids are hidden | Generic run only | No fridge/excursion card |
| Coverage and quarantine | Partial - quarantine chore exists | Partial - coverage read, sale gate | Generic run only | No coverage gauge or disease risk view |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- Guided Farm has no health-programme scheduling, vaccination task, health-status read or cold-chain action; only herd status, diagnostic, treat and quarantine are present (src/_astro/src/game/action-catalog.ts:41-337).
- No preventive-care calendar: tasks due/overdue, coverage %, fridge temperature and excursions are only Inbox text or generic deadlines.
- Cold-chain recovery needs `repair_infrastructure_asset` with an `assetId` that the form hides (src/_astro/src/components/forms/schema-form.tsx:377-378), so a failed water/power asset cannot be repaired from the UI.
- Diagnostic results are not persisted in a UI history; each read overwrites the Inbox view and older results are trimmed after 50 entries (src/_elysia/app/src/sessions/manager.ts:828-861).
- The Shop dialog is unreachable (src/_astro/src/islands/GameScreen.tsx:112, 760-769) and session creation exposes no seed or opening scenario.

## Recommended UX
- Add a **Herd health** card: programme tasks due/overdue, coverage %, fridge temperature and excursion state, quarantine/withdrawal, and a Run due task button.
- Add a vaccination flow that checks cold chain, herd and pathogen before calling `husbandry_task`.
- Add a diagnostic history table (date, kind, result range, next due) and a one-click power/fridge repair shortcut.
- Show coverage as a gauge with the disease-introduction risk it affects.
- Wire the Shop trigger; add seed/opening-scenario to New Farm and Play.

## Priority
P2 - the core prevention actions work in Manual through the herd picker; the gap is scheduling and cold-chain visibility.

## Acceptance script
1. Start a Manual session; call `get_herd_health_status` and confirm tasks, coverage and fridge state.
2. Schedule a health programme and advance to the due day.
3. Run a diagnostic when due; confirm the noisy result and veterinary charge.
4. Vaccinate through `husbandry_task`; confirm the care ledger and coverage change.
5. Simulate a power outage and confirm the fridge excursion is reported; try to repair the asset and confirm the asset field is missing.
6. Quarantine a herd and confirm the sale gate.
7. Open Guided Farm and confirm only the generic diagnostic/treat/quarantine chores exist.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `husbandry_task`, `manage_livestock`, ...); no core tool is missing.
- Known core issues carried from the prompt, not re-audited here: PHH-8 (Low) - `herdWorkFor` returns a synthetic zero-excursion fridge; PHH-11 (Low) - the alternate vet route does not stamp care.
