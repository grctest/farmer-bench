# Stage 3 — Advice observation

A paid advice read must produce a seeded noisy signal with the published bias and lag, and it must not leak hidden truth for free. Current source delivers a real, cash-charged, truth-stripped observation; the lag is still cosmetic — it backdates and widens noise rather than delaying delivery.

## What works

- `get_advice` selects a source (`src/farmbench/tools/registry/info-advice.ts:103-105`), seeds the noise from the `advice` stream addressed by seed/day/phase/source (`:187-203`), and calls `adviceObservation` (`:204`). The engine applies directional bias and `(1 − accuracy)` spread (`src/farmbench/engine/info-network.ts:309-318`) and publishes a coarse 0.25-unit error band computed only from published parameters (`:314-319`).
- The observation type deliberately omits the hidden `truth` field (`info-network.ts:265-287`), and the response returns only the shaped observation (`info-advice.ts:254-271`). [[lat.md/information-programs#Advice and rumours]]
- The read has real cash/ledger side effects: `professional_fees` debit / `cash` credit and `cashCents` rebuild (`info-advice.ts:205-224`), plus owner-hour accrual (`:226-245`) and `adviceVisits` increment (`:246-250`).
- Source quality and held knowledge flags tighten the noise (`:143,176-185`), so the published accuracy/bias/conflict values change the number returned.

## What is broken or missing for an AI agent

- `lagDays` only sets `observedAt: offsetInfoDays(current, -lagDays)` and `stalenessMultiplier = 1 + lagDays * 0.15` (`info-advice.ts:157,186,263`). The observation is returned in the same call; `adviceObservation` has no lag parameter (`info-network.ts:297-302`). An agent can buy a 3-day-lagged bulletin and price a sale with it immediately, paying only a wider band — the advertised timeliness trade-off is fictitious.
- No `lastPriceSignal` is persisted: `get_advice` writes only `adviceVisits`, existing `rumours` and `knowledgeFlags` (`info-advice.ts:205-252`). The signal exists only in the response, so after compaction or a `sleep` the agent cannot recall what it paid for.

## How to fix

Stage paid reads as pending artifacts with a due day from `advisedLagDays`/`addInfoDays`, deliver via notices/`buildObservation` on the due day, and persist a bounded `lastPriceSignal` (source, topic, value, accuracy, bias, lag, observedDay, seed) for later decision reference. [[lat.md/information-programs#Information dating]]

## Evidence

- `src/farmbench/tools/registry/info-advice.ts:103-105,143,157,176-185,187-224,226-271`; `src/farmbench/engine/info-network.ts:265-287,297-328`.
- `src/farmbench/engine/info-subscriptions.ts:178` (`advisedLagDays`), `src/farmbench/engine/info-state.ts:196` (`addInfoDays`).
- Probe unavailable; source-verified with live-caller chain.
