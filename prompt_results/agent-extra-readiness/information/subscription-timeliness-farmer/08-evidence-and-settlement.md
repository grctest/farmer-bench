# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that paid fidelity/timeliness landed, or is the mechanic cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Public no-op year steps | 1460 (365 × 4 phases) | `bun run farmbench run --seed 1`: `steps: 1460` |
| Public no-op year NAV | 21,175,513 cents | same run |
| Public no-op final hash | `dbf0ca3effa1e761512357a059eba7d962c66a5032537d1556670e17de748849` | same run |
| Persona phase calls | 1095 `end_phase` + 365 `end_day` = 1460 advancing calls | `probe.season.endPhaseCodes` |
| Persona final clock | `yearIndex 1, day 1, morning, ticks 1460` | `probe.season.finalClock` |
| Persona subscription after year | `['agronomy_service']` still active | `probe.season.activeSubscriptionsInState` |
| Persona advice reads / visits in year | 8 / 8 | `probe.season.adviceReads`, `.adviceVisits` |
| Persona final cash | 8,198,845 cents | `probe.season.finalCashCents` |
| Reading value moved by subscription | yes: 519.4 → 517.57 (advice), 33.315 → 33.905 (scouting nitrate) | `probe.fidelityAndDelivery`, `probe.scouting` |
| Lag/visit cost moved | lag 1 → 0; cost 15000 → 0 (covered) | `probe.fidelityAndDelivery` |
| Fee debited | −42,000 cents | `probe.fidelityAndDelivery.subscribe.cashDelta` |
| Work order / field changed by the read | **no** — both serialized states identical | `probe.decisionEffect` |

## What works

- The season and four-phase clock are real: 1460 ticks, matching `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` × `src/farmbench/engine/clock.ts#PHASES.length`, and consistent with `lat.md/simulation.md#Phase clock` (lines 7–11) and `lat.md/core-primitives.md#Calendar` (lines 25–29). Reflection requires `end_day` on 365 days, which the persona handled; all 1460 calls returned `ok`.
- The subscription persists across the full year (`subscriptions: ['agronomy_service']` at `yearIndex 1`), and its `expiresYearIndex`/`expiresDay` (`info-subscriptions.ts:103-120`) are filtered by `activeSubscriptions:123-136`. The purchase is not silently dropped at the year boundary.
- The observable fidelity/timeliness effects are produced by real seed-addressed draws (`uniform` on the `advice` stream in `info-advice.ts:167-183`, `normal` in `scouting.ts:203-211`), so the before/after difference is reproducible from the seed, not injected by the probe.

## What is broken or missing for an AI agent

- **No year artifact records that fidelity/timeliness landed.** The 1460-tick run writes a cash total and state hash, but nothing in `farmbench run`, the dispatcher transcript, or any report captures "subscription X reduced reading error from E0 to E1 / lag from L0 to L1". The evidence exists only transiently in tool return data; a rerun must re-derive it. This violates the "evidence over claims" posture in `lat.md/design-decisions.md#Evidence over claims` (lines 37–41) for this mechanic.
- **The settled outcome is unchanged by the purchase.** Because both decision surfaces are presence-based or hidden-truth-based (stage 7), the subscribed and unsubscribed years differ only in cash (−42,000 fee, waived visit fees) and in observation metadata/values the simulation never consumes. There is no NAV or ledger line attributing any outcome improvement to paid fidelity.
- **`observedAt` is not usable as year evidence at the start of a run** (day 1 clamped, stage 5 / F6), and the one subscription whose lag aligns with a covered source (`agronomy_service`, 1 day) has that lag flattened into a 15% noise-width term — so the "timeliness" evidence is a slightly tighter error band, not a delivered-at-a-different-time reading.
- **No profitability claim is made or implied here.** The public no-op year NAV (21,175,513) and the persona's final cash are shown as determinism/settlement evidence only, consistent with root `README.md`'s statement that no published fixed-seed year clears a profitability floor.

## Fix

1. Emit a bounded `infoEconomyEvidence` record per run (subscription id, fee cents, before/after `observationFidelity`, `lagDays`, `observed error`, source/topic) from `get_advice`/`scout_field_visit` into the run result / archive, so a `--seed 1` year has re-derivable evidence that the purchase landed.
2. Make at least one settled outcome depend on the tighter/fresher read (stage 7 fix), then bind a regression assertion to it (subscribed vs unsubscribed same-seed years produce different work-order/settlement lines).
3. Add a read-only `get_information_evidence` tool or extend `get_info_network` to expose the before/after record, so the agent and an auditor can see the paid effect without a separate probe.

## Evidence citations

`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/engine/clock.ts#PHASES`; `src/farmbench/engine/info-subscriptions.ts#createActiveSubscription:103-120`, `#activeSubscriptions:123-136`; `src/farmbench/tools/registry/info-advice.ts#get_advice:167-183`; `src/farmbench/engine/scouting.ts#scoutingObservation:203-211`; `lat.md/design-decisions.md#Evidence over claims:37-41`; `lat.md/simulation.md#Phase clock:7-11`; `lat.md/core-primitives.md#Calendar:25-29`; probe fields `season`, `fidelityAndDelivery`, `decisionEffect`; evidence files `cli-noop-seed1.txt`, `probe-seed1.json`.
