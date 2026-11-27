# Rumour-reliability farmer — readiness audit index

Scope: one narrow systems lens — **do rumours carry a usable trust signal, and do event knowledge flags actually change decisions?** The audit adopts a `--seed 1` tool-calling agent through a full 365-day season and checks that rumours are generated deterministically, that reliability tags reach a readable per-rumour trust value, that rumour reads and event attendance are registered and callable, and that an acquired flag changes a real risk rate or work order rather than being advisory. It does not audit broad profitability, the paid-advice or sensor subsystems (except where a rumour/flag directly touches them), or home-life/succession mechanics.

## Probe setup

All observed results below were produced by running the repository through its public tool surface with the working Bun (`export PATH="/workspace/.tools:$PATH"`, Bun 1.4.4) and an isolated `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-02`. No live model provider was invoked. The probe scripts are preserved under [`evidence/`](evidence/) (`probe.ts`, `probe2-repro.ts`, `probe3-repro.ts`) together with their captured outputs; no report value below was hand-authored except where a file is explicitly labelled a summary of observed stdout.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Environment smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, final clock day 2 / morning, `stateHash: e4f7b0d0…` |
| Main persona probe | `bun /tmp/opencode/probe-information-02/probe.ts` (`createRun({seed:'1'})` → `createSession` → `invokeTool('get_observation')`, `attend_event`, `get_info_network`, then 1460 × `end_phase`) | 7 rumours, deterministic across repeat calls, `stateChange:false` on all; `attend_event` → `OK`, cash `10000000 → 9940000` (−6000), flag stored; 1460 ticks, final clock year 1 / day 1 / morning, NAV `4590845` cents, rumours still delivered; `buildObservationHasRumours:false`, `buildObservationHasKnowledgeFlags:false` (31 keys) |
| Tool-schema / rejection probe | `bun /tmp/opencode/probe-information-02/probe2.ts` (`exportToolSchemas()` + wrong-phase and unknown-id `attend_event` calls) | `get_observation`, `attend_event`, `get_info_network`, `get_advice` present and callable with `eventId`; wrong-phase → `WRONG_PHASE` (`event runs in afternoon`); unknown id → `UNKNOWN_ID` with all 5 event ids |
| Rumour-surface / persistence probe | `bun /tmp/opencode/probe-information-02/probe3.ts` | `get_info_network.rumours = 0` (a **number**) vs `get_observation.rumours` = array of 7; flag `grain_rescue_training` still in state and in `get_info_network` after 8 phase advances |
| Caller-chain grep | `grep -rn "adjustedRiskRate\|knowledgeFlagReduction" src scripts` | definitions in `info-network.ts`, re-exports in `public/engine.ts` + `public/engine-misc.ts`, one unit test — **zero production callers** |
| Caller-chain grep | `grep -rn "knowledgeFlags" src scripts` | state type + `attend_event` writer + two read-only status echoes; no risk rate, work order, settlement, or scoring consumer |
| Caller-chain grep | `grep -rn "rumour" src/farmbench/tools/registry` | only `observe.ts` (`get_observation`); no tool accepts a rumour/tag/confidence as input |

A transient environment issue blocked re-running probes 2 and 3 after capture: a concurrent actor left `src/farmbench/engine/soil-grading.ts` mid-write (`error: Unexpected }` at line 268), which broke subsequent module loads. `src/` was not modified by this audit; the already-captured outputs and scripts are preserved in `evidence/`.

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about rumours, reliability bands, enabling brief/event tools and knowledge flags.
2. [Seeded generation](02-seeded-generation.md) — `seededBriefingRumours` under fixed `--seed 1`: determinism, non-emptiness and delivery.
3. [Trust signal](03-trust-signal.md) — `RUMOUR_RELIABILITY`, `rumourTruthRate` and the per-rumour `confidence` value the agent can weigh.
4. [Tool exposure](04-tool-exposure.md) — registration, routing, phase availability and callability of rumour reads and `attend_event`.
5. [Event flags](05-event-flags.md) — whether attendance grants a flag that reaches state and persists.
6. [Flag effect](06-flag-effect.md) — whether `knowledgeFlagReduction`/`adjustedRiskRate` change a live risk rate or decision, or are export-only.
7. [Decision and settlement](07-decision-and-settlement.md) — whether acting on a rumour/flag changes a work order or settled outcome.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a fixed-seed 365-day year actually evidences about the trust signal and flag effect.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `knowledgeFlagReduction`/`adjustedRiskRate` have no production caller; `attend_event` promises a risk-rate reduction that never happens, and flags are only stored and echoed.
2. **High** — rumours and knowledge flags are absent from `buildObservation`, the view used to build provider prompts; a text-only agent must guess to call `get_observation` to see its briefing.
3. **Medium** — two rumour surfaces disagree: `get_observation` returns 7 briefing items while `get_info_network` returns `rumours: 0` (a number), and the seeded briefing is never persisted.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/information-programs.md#Advice and rumours`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-plumbing.md#System tool groups`, `lat.md/simulation.md#Phase clock`, `lat.md/core-primitives.md#Random draws and canonical hashing`, `lat.md/events-markets.md#Events`, `lat.md/agent-readiness.md#Agent readiness audits`.
