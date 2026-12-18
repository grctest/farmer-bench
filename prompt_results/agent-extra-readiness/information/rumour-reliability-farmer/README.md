# Rumour-reliability farmer — agent-readiness audit

**Lens:** rumours carry a usable trust signal and event knowledge flags actually change decisions.
**Persona:** an AI agent running one fixed-seed (`--seed 1`) 365-day season through the public tool surface. No live model provider was invoked and no runtime/test probe was run; every conclusion is derived from the current source and the non-test `lat.md` docs.

**Verdict: NOT READY under this lens.** The mechanical loop is wired: `get_observation` delivers seven deterministic rumours with a published reliability band, `attend_event` really charges cash/hours and persists a knowledge flag, and that flag *does* reach one live consumer — the `get_advice` fidelity multiplier. But the two guarantees the prompt cares about fail at the decision stage:

- No work order, risk gate, or settlement reads a rumour or its reliability/confidence; `stateChange` is always `false`, no outcome is recorded, and `info.rumours` is never incremented. The "trust signal" is a static, unvalidated prior.
- The knowledge flag changes *paid-advice precision only* (`KnowledgeFlagReadout.appliesTo: 'advice-fidelity'`). It never changes a field risk rate or a work order. The one decision-adjacent path is a fresh price signal moving a `sell_spot` quote by at most 100 bps — advice fidelity, not a flag-driven risk reduction.

The historical suspicion "the flag helpers are export-only with no live consumer" is only partly true: `knowledgeFlagReduction` has a real caller chain, but its effect is confined to advice fidelity.

Severity counts: **2 High, 2 Medium, 2 Low** (see [findings-and-fixes.md](findings-and-fixes.md), which includes a *Resolved since prior audit* subsection — none of the prior findings were fixed).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_observation` appends seven rumours; `buildObservation`'s `info` slice exposes flags/offers/advice but not rumours. |
| 2 | Seeded generation | [02-seeded-generation.md](02-seeded-generation.md) | `seededBriefingRumours` is deterministic on the isolated `advice` stream and always non-empty (7 rows). |
| 3 | Trust signal | [03-trust-signal.md](03-trust-signal.md) | `RUMOUR_RELIABILITY` is published and drives the price-claim draw; `rumourTruthRate` is an unused deprecated alias. |
| 4 | Tool exposure | [04-tool-exposure.md](04-tool-exposure.md) | `get_observation`, `get_advice` and `attend_event` are registered, admitted and routed by the dispatcher. |
| 5 | Event flags | [05-event-flags.md](05-event-flags.md) | Attendance is a real state mutation: fee, owner hours and a persisted permanent flag. |
| 6 | Flag effect | [06-flag-effect.md](06-flag-effect.md) | Only live consumer is `get_advice` fidelity; no field risk rate or work order reads a flag. |
| 7 | Decision and settlement | [07-decision-settlement.md](07-decision-settlement.md) | No rumour reaches any decision; a flag reaches at most a ±100 bps advice-led spot-sale multiplier. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic metadata exists, but no counterfactual/claim outcome is persisted or settled. |

## Design docs consulted

Only non-test `lat.md` docs and the root `README.md` were read as design intent, chiefly `lat.md/information-programs.md#Advice and rumours`, plus `tool-plumbing.md#Information economy`, `tool-catalog.md#Observation and memory`, `state-model.md`, `simulation.md#Phase clock`, `public-api.md#API surface`, `web-client.md` and `provenance-integrity.md`. The `plans/` and `deferred/` folders and `lat.md/tests/**`, `lat.md/.cache/**` were excluded.

## Evidence labels

- **source-verified** — read in this checkout (file/symbol cited).
- **committed-artifact** — a committed doc/artifact (`lat.md`, manifest).
- **static-inference** — derived from the deterministic function body; no runtime execution.
- **runtime-probed** — none. Fixed-seed dispatcher probes were skipped per operator instruction; no tests or test harnesses were run.
