# Paid-consultation farmer — readiness audit index

Scope: one narrow systems lens — **do consultation fee, delivery latency, confidence scope and the per-specialist cap all hold?** The audit drives a fixed `--seed 1` season through the public dispatcher: it books consults with each specialist, checks the fee is a real cash outlay, checks replies only arrive after the promised nights, checks the reply is scoped to the specialist's domain, checks suggestions stay inside a closed vocabulary, and spams one specialist to test the cap. It does not audit advice, rumours, sensors, home life, succession, or broad farm profitability.

## Probe setup

All observed results below were produced by running the repository through its public tool surface with Bun (the project declares Bun ≥ 1.3.14). The working `bun` at `/workspace/.tools/bun` was prefixed onto `PATH`, and every probe used a unique `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-06` to avoid parallel-run lock conflicts. The probe scripts are temporary harnesses under `/tmp/opencode/` that import the live `src/` modules; no repository file was edited and no live model provider was invoked. A transient parallel-agent edit left `src/farmbench/engine/soil-grading.ts` unparsable at 05:47; it was fixed at 05:49 and every probe below was (re)run against the repaired live tree. No report value was hand-authored: every number is from an actual command/probe run.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| CLI smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, `finalClock 0:2:morning`, hash `e4f7b0d0…` |
| No-op season | `bun run farmbench run --seed 1` | 1460 steps, `navCents: 21175513`, final hash `dbf0ca3e…` |
| Dispatcher fee/cap probe | `probe-consultation.ts` (`createRun({seed:'1'})` → `createSession` → `invokeTool('manage_consultation', …)` → `get_observation` → `end_phase`) | vet request `OK`, `costCents 25000`, cash `10,000,000 → 9,975,000`, `professional_fees 0 → 25000`, `arrivalDay 3`; 7th `union_rep` request `RECORD_CAP_EXCEEDED` |
| Orientation/scope probe | `probe-consultation-2.ts` | fresh observation mentions neither "consult" nor "specialist"; after request the only consult alert is `Consult requested from vet`; `vet+finance`, `agronomist+contract`, `lawyer+health` all return `OK` |
| Latency trace | `probe-consultation-2.ts` (`end_phase` ×20 with status readback) | suggestion/confidence stay `null` through arrival day 3; first non-null at day 4 afternoon (`treat`, `0.722`); engine record resolves on the night of day 3 |
| 365-day settlement | `probe-consultation-year.ts` | 6 consults booked day 1, all 6 resolved by `1:1:morning`; suggestions `treat / seek_second_opinion / no_action / change_plan`; `professional_fees = 107000`; 6 `CONSULT_REPLY_READY` notices; `assertStateInvariants` ok |
| Reply-visibility probe | `probe-consult-notice.ts` | no `CONSULT_REPLY_READY` in observation notices; alert reads `Consult reply pending from vet`; `status` specialists = six ids only |
| Schema check | `exportToolSchemas()` + `input-schema-fallbacks.json` inspection | `manage_consultation` is registered (`domain: observe`, `phase: M/A/E`) and its fallback keys include `action`, `specialistId`, `topic`, `brief` |

## Stage documents

1. [Orientation](01-orientation.md) — whether observation and info reads expose specialists, fees, confidence scopes and the request tool.
2. [Tool exposure](02-tool-exposure.md) — whether `manage_consultation` is registered, routed, and callable from a seed-1 run.
3. [Fee debit](03-fee-debit.md) — whether the documented fee is a real cash outlay.
4. [Latency](04-latency.md) — whether a reply is delivered only after the promised nights.
5. [Confidence scope](05-confidence-scope.md) — whether the reply is limited to the specialist's domain.
6. [Suggestion vocabulary](06-suggestion-vocabulary.md) — whether suggestions are closed-vocabulary with no hidden truth.
7. [Per-specialist cap](07-per-specialist-cap.md) — whether spamming one specialist is blocked.
8. [Evidence and settlement](08-evidence-and-settlement.md) — whether a seed-1 365-day year produces observable evidence the four guarantees held.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `requestConsultation` has no specialist↔topic domain map; `vet+finance`, `agronomist+contract`, `lawyer+health` all book `OK`, and confidence ignores topic: replies are omniscient across the farm.
2. **Medium** — `buildObservation` and `manage_consultation status` publish no fee, lag, accuracy or confidence-scope metadata, and resolved replies produce no agent-visible "reply ready" signal.
3. **Low** — replies pick a suggestion by a uniform draw over the closed vocabulary, independent of brief content or topic, so a paid reply carries no domain-grounded information.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/information-programs.md#Professional consultations:51-55`, `lat.md/architecture.md#Run lifecycle`, `lat.md/simulation.md#Phase clock:7-11`, `lat.md/simulation.md#Tick ordering:13-17`, `lat.md/tools.md#Agent tools`, `lat.md/tool-catalog.md#Tool catalog`, `lat.md/tool-domains.md#Schema fallbacks:31-35`, `lat.md/finance.md#Night settlement`, `lat.md/finance-night.md`, `lat.md/state-model.md#Core and extensions`, `lat.md/error-model.md#Tool result codes`, `lat.md/agent-readiness.md#Agent readiness audits`.
