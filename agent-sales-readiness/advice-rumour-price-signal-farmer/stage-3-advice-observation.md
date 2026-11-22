# Stage 3 — Advice observation

At this stage the agent pays for a source-specific read and expects a seeded noisy signal that reflects the source's published accuracy, bias and lag. The core mechanic is live and well built: `get_advice` charges cash and owner hours, draws noise on the seeded `advice` stream, calls `adviceObservation`, and strips the hidden truth. The weakness is the lag dimension: the published lag only backdates the observation and widens its noise; the paid read is returned immediately, so a "three-day-lagged bulletin" can be acted on the same day it is bought.

## What works

- `get_advice` is a real mutation tool: it validates the source id, checks cash (`info-advice.ts:102-117`) and owner hours (`:118-130`), posts a balanced `professional_fees`/`cash` ledger entry (`:187-206`), updates `finance.cashCents` from the ledger (`:212-215`), accrues worked hours (`:207-226`) and increments `adviceVisits` (`:227-232`). [[lat.md/information-programs#Advice and rumours]]
- The seed and noise path is deterministic: `uniform(seed, 'advice', day, rngPhaseCoordinate(...source.id), 0)` drives a centred noise term, scaled by a clamped sensor × subscription `fidelityMultiplier` and a `stalenessMultiplier` (`info-advice.ts:144-183`). [[lat.md/simulation#Determinism]]
- `adviceObservation` applies the published bias and accuracy: `value = truth*(1+bias) + noise*(1-accuracy)*|truth|`, rounded to cents, with `error` computed against the engine truth (`src/farmbench/engine/info-network.ts:290-317`). A unit test asserts a more accurate source lands closer to truth (`tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:352-363`).
- Ground truth is genuinely hidden from the published response: the return type carries `truth`, but `get_advice` destructures it away (`info-advice.ts:185-186`, `:250`), matching the doc promise in [[lat.md/information-programs#Advice and rumours]].

## What is broken or missing for an AI agent

- **Lag never delays availability.** The tool description promises reads that "arrive with the published lag" (`info-advice.ts:46`), but `lagDays` only feeds `observedAt: offsetInfoDays(current, -lagDays)` and `stalenessMultiplier = 1 + lagDays * 0.15` (`:146-166,245`). There is no pending artifact, due day, notice, or Night pass: the observation is returned in the same call (`:208-252`).
- **Bias is a blind multiplicative tilt.** `adviceObservation` always applies `truth*(1+bias)` (`info-network.ts:304-305`), so a source with bias 0.12 always overstates by 12% even when the underlying draw is otherwise accurate. The published bias is a deterministic offset, not a directional tendency an agent can estimate — and it is not calibrated (see Stage 2).
- **`truth` is exposed by the public library surface.** `adviceObservation` returns `truth` in `AdviceObservation` (`info-network.ts:266-281,311`) and `src/farmbench/public/engine-misc.ts:84` re-exports the raw function. The "never published to the agent" guarantee rests solely on each caller stripping the field, not on the type.
- **No signal is persisted.** The state update after a paid read records only `adviceVisits`, `rumours` and `knowledgeFlags` (`info-advice.ts:227-232`); the observation itself lives only in the tool response, so no later sale code can reference it.

## How to fix

1. Stage paid reads as pending information artifacts with a due day derived from `advisedLagDays` via `info-state.ts#addInfoDays`; deliver them through `buildObservation` notices on the due day. Keep `observedAt` and `lagDays` in the payload.
2. Make bias probabilistic: scale a seeded directional draw by `source.bias` inside `adviceObservation` (`info-network.ts:304-305`) so a published bias describes a tendency rather than a guaranteed offset, and add a fixed-seed skill test.
3. Split the public API into `adviceObservationWithTruth` (engine-only) and `adviceObservation` returning a `PublishedAdviceObservation` with no `truth` field; update the re-export at `public/engine-misc.ts:84`.
4. Persist a bounded `lastPriceSignal` in the info-network state (`adviceVisits` block at `info-advice.ts:227-232`) containing source, topic, value, accuracy, bias, lag and observed day, so a downstream sale tool can reference it.

## Evidence

Source-verified: `info-advice.ts:46,102-130,144-183,185-186,187-252`; `info-network.ts:266-317`; `public/engine-misc.ts:84`; `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:352-363`. Runtime dispatcher probe unavailable (environment EIO), see F-13.
