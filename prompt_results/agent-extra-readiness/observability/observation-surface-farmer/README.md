# Observation-surface audit

Prompt source: `prompts/extra-prompts/observability/01-observation-surface-farmer.md`.
Lens: every actionable `Observation` slice appears on a seeded run, through the
public tool surface, over a 365-day season.

## Method

Source-only audit of the FarmBench tree as checked out in this workspace. No
runtime probe, dispatcher call, live model provider or test suite was run: the
batch rules (`prompt_results/_rerun/RULES.md`) forbid runtime probes and the
full check chain. Every finding therefore cites a `file#symbol` pair and its
live-caller chain, and runtime behaviour is explicitly marked **not re-probed**
(see `verification.md`).

Design intent was read from the non-test `lat.md` docs (`tools.md#Observations`,
`runner-internals.md#Observation and result caching`), `README.md`, and the
source they name.

## Verdict

PASS WITH FINDINGS. The observation surface is real, live and broad, and the
prompt's headline suspicion - that readiness, `pendingInputs`, `cashFlow` and
`domains` never reach the observation - does **not** reproduce: readiness
(crew + herd care), pending inputs and cash flow are all assembled into
`Observation`. The defects are narrower: the main provider prompt builds the
observation **without the run seed**, so weather-derived slices degrade to
plausible defaults and seed-dependent alerts use the wrong seed; `mode:'delta'`
silently omits several actionable slices; and a few actionable slices carry no
enabling tool.

Severity counts: **2 High, 9 Medium, 4 Low** (15 findings).

## Documents

| File | Stage |
| --- | --- |
| `stage-01-tool-exposure.md` | 1. Tool exposure |
| `stage-02-slice-inventory.md` | 2. Slice inventory |
| `stage-03-readiness-visibility.md` | 3. Readiness visibility |
| `stage-04-pending-inputs-and-cash-flow.md` | 4. Pending inputs and cash flow |
| `stage-05-domain-slices.md` | 5. Domain slices |
| `stage-06-enabling-tools.md` | 6. Enabling tools |
| `stage-07-caching.md` | 7. Caching |
| `stage-08-evidence-and-settlement.md` | 8. Evidence and settlement |
| `findings-and-fixes.md` | Severity-ranked findings with exact fixes |
| `verification.md` | Evidence trail and environment limitations |

## Key source anchors

- `src/farmbench/engine/observe.ts#buildObservation` (line 3336)
- `src/farmbench/engine/observe.ts#Observation` (line 2256)
- `src/farmbench/engine/observe.ts#cachedObservation` (line 741)
- `src/farmbench/engine/observe-views.ts#buildObservationContext` (line 3857)
- `src/farmbench/engine/observe-views.ts#buildObservationTail` (line 4246)
- `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 494)
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 311)
