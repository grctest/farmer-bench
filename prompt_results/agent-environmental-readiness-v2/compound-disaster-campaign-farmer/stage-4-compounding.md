# Stage 4 — Compounding (compound-disaster-campaign farmer)

**Stage question:** do overlapping hazards amplify through a compound factor rather than summing or being ignored?

Verdict: **Functional but tightly capped.** `compoundEventFactor` is live and persisted; amplification is bounded at ×2 and then further clamped to magnitude 1, so high-severity stages do not compound.

## What works

- `createEventSystem` computes `alreadyActive` (currently active events) plus `triggered.length`, calls `compoundEventFactor` (`src/farmbench/engine/events.ts#compoundEventFactor:728-734`) and stamps `compoundFactor` on every new event (`:348-357`). `compoundEventFactor` returns `min(2, 1 + (n-1)*0.25)` — a real increasing curve for n≥2.
- `eventSeverityMagnitude` (`events.ts#eventSeverityMagnitude:88-97`) multiplies base severity by `max(1, compoundFactor)`, reaching real physics: storm outages (`events.ts:504-530`), structure damage (`:531-539`), flood asset exposure (`:540-559`) and market price factors (`src/farmbench/engine/market-system.ts:172-176`).
- `eventLossCents` accepts `compoundFactor` (`src/farmbench/engine/events-breadth.ts#eventLossCents:121-140`, clamped to ≤2) and is used for `fire` repair cash (`events.ts:361-386`).
- Observation exposes `compoundFactor` and `activeHazardCount` (`observe-views.ts:923-937`), and `get_disaster_campaign` recomputes the factor (events registry `:176-193`).

## What is broken / missing

1. **Cap neutralizes amplification for high-severity stages (Medium-High).** `eventSeverityMagnitude` clamps to 1 (`events.ts:92-96`). A campaign step with `high` severity (base magnitude 1) gets no amplification no matter how many hazards overlap; `medium` (0.7) amplifies only up to 1.0 at n≥3. Most scripted campaign steps have severity ≥0.6 → `high`/`medium`, so the headline ×1.25/×1.5/×2 curve is largely unobservable.
2. **Compound loss only priced for `fire` (Medium-High).** `eventLossCents` with `compoundFactor` is used at `events.ts:363-367` for `fire` repairs only (`non-crop-insurance.ts:499` is the other caller). Campaign stages (hail/wind/flood/replant) drive consequences through structure/outage/flood helpers that clamp at magnitude 1 (see above), so overlap does not increase their cash loss.
3. **Incidental overlaps from independent rolls (Medium).** Non-campaign events are drawn independently (`events.ts:246-313`), so `activeHazardCount` can be inflated by unrelated events rather than the staged chain.

## How to fix

- Raise the magnitude ceiling for compound events (e.g. allow up to 1.5 into damage/settlement) or move amplification to `eventLossCents` and use it for all campaign-stage losses, not only `fire`.
- Price every campaign step's loss through `eventLossCents({..., compoundFactor})` (debug a staged counterfactual showing n=1 vs n=3 NAV delta).
- When a campaign is active, count only campaign steps for the visible `compoundFactor` (keep incidental hazards separate).

Cross-refs: [[lat.md/events-markets#Events]], [[lat.md/events-markets#Event magnitude and breadth]], [[lat.md/scoring#NAV and outcomes]].
