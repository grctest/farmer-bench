# Honest-advice-reader farmer — readiness audit index

Scope: one narrow systems lens — **`get_advice` never reveals hidden truth, even indirectly, so a published absolute error must not let an agent reconstruct the concealed value.** The audit runs fixed `--seed 1` probes through the public tool surface and dispatcher across a full 365-day season (1460 ticks), traces every named helper to a live caller, and checks whether the withheld `truth` field is genuinely withheld or only cosmetically removed. It does not audit broad farm profitability, sensors, subscriptions, or consultations except where the advice seam directly changes them. Farmer home life and succession are out of scope.

## Probe setup

All observed results were produced by actually running commands through the public tool surface with the working Bun (`export PATH="/workspace/.tools:$PATH"`) and a unique data dir (`FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-01`). No live model provider was invoked.

**Environment note:** several parallel audits were editing `src/` during this run; at 05:47 a concurrent edit left `src/farmbench/engine/soil-grading.ts:261-268` transiently syntactically invalid, which blocks Bun's transpiler for every probe. To keep probes running without modifying the live tree, the runnable sources were mirrored to `/tmp/opencode/farmbench-mirror` and only that one malformed return block was restored there to its evident intent (indentation/brace fix); `info-network.ts` and `info-advice.ts` were byte-unchanged by the concurrent edits (mtimes 04:02 and prior-day respectively). Probe scripts and their JSON outputs under `probes/` are the actual, unhand-authored results.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, stateHash `e4f7b0d0…` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, finalHash `dbf0ca3e…`, `navCents: 21175513` |
| Advice-leak probe | `bun probes/probe-advice-leak.ts` (24 `get_advice` dispatcher calls, 8 sources × 3 topics) | `getAdviceRegistered: true`, `getAdviceAvailableMorning: true`, `candidateSetContainsTruth: 24/24`, `literalTruthKeyHits: 0` — the canonical truth equals `value-error` or `value+error` on **every** read |
| Orientation/catalog probe | `bun probes/probe-orientation.ts` | 8 catalogued sources, no `truth` in catalog or free read, 7 briefing rumours, `observationMentionsGetAdvice: false`, `get_info_network`/`attend_event` callable, `attend_event` OK with flag stored |
| Settlement scan | `bun probes/probe-settlement.ts` (full 1460-tick year) | `phasesAdvanced: 1460`, 1180 notice texts, 0 alert texts, **0 notice/alert leak hits** for the published advice value/error |
| Live-caller trace | `grep -rn` across `src/` for each named symbol | `adviceObservation` has exactly one production caller (`info-advice.ts:184`); `adviceQualityMultiplier`, `adviceBiasScore`, `adviceConflictDiscount`, `adjustedRiskRate`, `knowledgeFlagReduction` have no production callers |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees before it requests advice.
2. [Tool exposure](02-tool-exposure.md) — registration, dispatch, schemas, and fixed-seed callability of `get_advice`.
3. [Source catalog](03-source-catalog.md) — `PUBLISHED_ADVICE_SOURCES` redaction before the tool layer.
4. [Observation shape](04-observation-shape.md) — exactly which `adviceObservation` fields are published vs concealed.
5. [Error reconstruction](05-error-reconstruction.md) — the algebraic attack that recovers the concealed value.
6. [Bias and conflict](06-bias-and-conflict.md) — whether bias/conflict/quality helpers only adjust opinion or leak ground truth.
7. [Settlement check](07-settlement-check.md) — advice vs realized state at settlement; notice/alert disclosure scan.
8. [Evidence and settlement](08-evidence-and-settlement.md) — full-year observable evidence and final verdict.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `get_advice` publishes both `value` and `error`; the concealed truth is recovered as `value ± error` in 24/24 fixed-seed reads.
2. **High** — the truth-bearing `AdviceObservation` type is on the public barrel and redaction is a one-off destructuring at a single call site, so any new caller gets `truth` directly.
3. **High** — `adviceBiasScore`/`adviceConflictDiscount`/`adviceQualityMultiplier` have no production caller, so published `conflictOfInterest` never changes the observation.

## Documentation grounding

Design intent read per section 1: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/information-programs.md#Advice and rumours` (lines 7–11), `lat.md/providers.md#Fidelity and perturbation` (lines 25–29), `lat.md/tool-catalog.md#Info, compliance, and systems` (lines 37–43), `lat.md/tools.md#Observations` (lines 19–25), `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35), `lat.md/information-programs.md#Sensors and subscriptions` (lines 13–17), `lat.md/provenance-integrity.md#Cross-linking`, `lat.md/architecture.md#Module layers`.
