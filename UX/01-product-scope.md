# Product scope

This document defines what the dashboard and human-play mode are for, who uses them, and what "done" means before architecture or code decisions.

## 1. Problem statement

FarmBench is currently a CLI-only benchmark. Operators can run seasons, inspect persisted evidence, and play a text loop, but they cannot:

- see configuration, runs, replays, and leaderboards in one place;
- watch a long season progress without reading logs;
- let a person drive the same simulation through a usable interface;
- compare AI and human decisions on the same world;
- switch between AI, human, and copilot control under one evidence model.

The goal is a local operator dashboard with a human-play toggle, not a farming game. The simulation is already deep; the product problem is making roughly 500 tool definitions and dozens of farm domains legible without hiding consequences or automating decisions for the player.

## 2. Goals

- G1: One local command starts a dashboard that shows configuration, catalog summary, runs, seasons, and live progress.
- G2: Read-only inspection is excellent: replay frames, diffs, timelines, reports, leaderboards, and transcripts.
- G3: Long AI runs and seasons can be started, watched, and canceled from the dashboard without blocking the server.
- G4: A human can play the same benchmark through an intuitive interface that uses the same dispatcher, tools, phases, and round budgets as a model.
- G5: A copilot mode can propose calls and require human approval before dispatch.
- G6: Human, copilot, advisor-assisted, and hybrid runs are clearly labeled and never pollute the AI leaderboard.
- G7: A human session survives a browser refresh and a server restart without losing committed progress.
- G8: The interface is honest: it shows facts, prerequisites, costs, and consequences; it does not hold the player's hand by default.

## 3. Non-goals

- N1: Competing with Farming Simulator or adding 3D, physics-rendered graphics.
- N2: Hosted multi-user accounts, cloud sync, or remote collaboration in the first release.
- N3: Changing engine physics, scoring formulas, catalogs, or golden results.
- N4: Making human runs comparable to AI runs on the same leaderboard.
- N5: A general-purpose JSON console as the primary UX. The raw tool console exists for experts, but it is not the main path.
- N6: Training or fine-tuning a model from human or AI turns.
- N7: Mobile-first design. The target is a desktop browser on the operator's machine.
- N8: Automatic advice by default. Advisor behavior is explicit and opt-in.

## 4. Personas

| Persona | Needs | Success looks like |
|---|---|---|
| Benchmark operator | Start seasons, watch progress, inspect failures, verify artifacts | Can go from `farmbench serve` to a running season in under two minutes |
| Benchmark author | Debug runs, compare models, read transcripts and diffs | Finds the failing phase and tool call in under five clicks |
| Human player | Learn the farm, make decisions, see consequences | Can plant, spray, harvest, hire, and sell without reading JSON |
| Researcher | Compare AI and human behavior on the same seed | Can open a side-by-side comparison with separate evidence labels |
| Casual operator | Check configuration and recent results | Can see what is configured and what ran without using the CLI |

## 5. Autonomy model

Autonomy is a per-turn property, not just a global toggle. Four levels are exposed:

| Level | Who proposes | Who approves | Who dispatches | Evidence label |
|---|---|---|---|---|
| `autopilot` | AI | none | AI | `ai` |
| `copilot` | AI | human | human-approved calls | `ai-assisted` |
| `advisor` | human | human | human, with optional AI advice shown | `human-advisor` |
| `manual` | human | human | human | `human` |

Rules:

- Only `autopilot` runs are eligible for the AI leaderboard.
- `copilot`, `advisor`, and `manual` runs go to the human board or are unranked.
- A run that changes autonomy level mid-run is `hybrid`. Hybrid runs are never ranked on either board by default.
- Scored runs fix their autonomy level at creation. Practice runs may switch levels between turns.
- The AI proposes in `copilot`, but the human must be able to edit or reject each proposal before it is dispatched.
- Advisor calls are outside the run loop: they never dispatch tools and never alter state. They are UI assistance, clearly labeled, and not part of the evidence.

## 6. User journeys

### J1: Operator inspects configuration and catalog

1. Run `farmbench serve`.
2. Browser opens the dashboard.
3. Overview shows data directory, seed mode, log level, provider configuration (configured or not), observability and perturbation defaults, catalog counts, and catalog hash.
4. No secret value is shown.

Acceptance: the operator can answer "where is my data, which provider is configured, and is the catalog valid?" without a terminal.

### J2: Operator starts and watches an AI season

1. Open Seasons, choose provider, model, seed set, runs, days, and optional report path.
2. Start the season.
3. The job appears with a live log and progress events: attempts started, completed, failed, and the current attempt's day/phase when available.
4. The operator can cancel; cancellation marks the attempt interrupted and preserves committed evidence.
5. On completion, the report and leaderboard are available in the same view.

Acceptance: no page reload is needed to see progress, and a canceled season leaves a verifiable report or an explicit failure state.

### J3: Player starts and plays a human run

1. Choose "Play", enter a participant name, choose seed visibility, observability, stance, and autonomy `manual`.
2. The play screen shows the day, phase, rounds left, cash, debt, NAV, alerts, deadlines, fields, herds, work orders, and available actions.
3. Selecting a field opens contextual actions: plant, spray, scout, harvest, and so on. Each action is a form with prerequisites and cost previews.
4. Multiple actions can be staged and submitted as one batch (one round, up to twelve calls).
5. Advancing the phase shows what will settle: payroll, obligations, weather, and market changes.
6. The session auto-saves at each phase boundary.
7. At day 365 or bankruptcy, the run is scored and appears on the human board.

Acceptance: a new player can complete a morning phase without typing JSON, and an expert can still reach any tool.

### J4: Copilot approves AI proposals

1. Start a run with autonomy `copilot`.
2. On each turn, the AI proposal appears as a list of calls with arguments and expected effects.
3. The human can approve all, edit a call, remove a call, or reject and write their own.
4. Only the final approved batch is dispatched and counted as the round.
5. The evidence records that the turn was AI-proposed and human-approved.

Acceptance: the AI never mutates state without explicit human approval, and the approval is visible in the transcript.

### J5: Researcher compares AI and human on one seed

1. Start an autopilot run and a human run with the same seed and horizon.
2. Open Compare.
3. The view shows both runs' NAV curves, cash, work orders, and key events aligned by day.
4. Each side is labeled with its autonomy and evidence class.
5. No combined ranking is shown.

Acceptance: the comparison is useful without implying that human and AI scores are the same metric.

### J6: Player resumes after a restart

1. A human session is in the afternoon of day 42.
2. The server restarts.
3. The dashboard lists the session as resumable at its last committed phase.
4. Resuming restores state, grid, history, and the round budget for the current phase.
5. The player continues without replaying earlier decisions.

Acceptance: the resumed state hash matches the last committed snapshot, and the UI clearly shows that a few in-flight UI actions may have been lost.

## 7. UX principles

- **Facts, not instructions.** Show alerts, deadlines, prices, prerequisites, and costs. Do not tell the player what to do unless the advisor is enabled.
- **Progressive disclosure.** Common workflows first; full tool surface behind "All tools" and a command palette.
- **Consequences before commitment.** Cost, time, and resource effects are shown before dispatch. Use `dry_run` where the tool supports it.
- **No fake precision.** Use the engine's real numbers and units; label estimates and projections.
- **One contract.** Human calls go through the same dispatcher and validation as model calls.
- **Batches are first-class.** A screen's actions can be staged and submitted as one round.
- **Reversibility is explicit.** Scored runs have no undo. Practice runs can branch from a snapshot and are labeled.
- **Keyboard-first.** Command palette, focus order, and shortcuts for phase advance and submit.
- **Honest labels.** `AI`, `AI-assisted`, `Human + advisor`, `Human`, and `Hybrid` are always visible.
- **No hidden automation.** Anything the system does automatically is named in the UI.

## 8. Content and tone

- Use short, direct labels. Prefer "Cash" and "Debt" over jargon.
- Money is displayed in dollars with cents; the API remains integer cents.
- Dates use the simulation calendar, not the wall clock.
- Errors explain the next valid action, not just the failure code.
- Tool descriptions come from the registry; curated copy is added only where the registry text is too terse.

## 9. Success metrics

These are local-product metrics, not benchmark metrics.

| Metric | Target |
|---|---|
| Time from `serve` to first run visible | Under 10 seconds on a warm machine |
| Time to start a human morning phase | Under 30 seconds for a new player |
| Clicks to answer "why can't I plant?" | One selection plus one disabled-action tooltip |
| Session resume success after restart | 100% at phase boundaries |
| Unauthorized mutation without a human action | Zero |
| Human or hybrid record on the AI board | Zero |
| Replay page render | Under 100 ms for 100 frames |
| Server idle memory | Under 150 MB excluding the browser |

## 10. Product acceptance criteria

- P1: The dashboard works with an empty data directory and explains what to do next.
- P2: The dashboard works with at least 100 runs and 10 seasons without visible lag.
- P3: Every read view returns a typed error for a missing or invalid run instead of a blank screen.
- P4: Human play can complete a full day using only the UI.
- P5: A human run can be resumed from the last phase boundary.
- P6: Copilot cannot dispatch without approval.
- P7: Human and hybrid runs are excluded from the AI leaderboard by construction, not by a UI filter only.
- P8: No seed or provider key appears in a public export produced from the dashboard.

## 11. Out of scope for the first release

- Multiplayer or shared sessions.
- Voice or touch input.
- A full in-game tutorial.
- Automated strategy coaching beyond the opt-in advisor.
- Mod support.
- Mobile layout beyond a usable narrow viewport.
- 3D or animated field rendering.
