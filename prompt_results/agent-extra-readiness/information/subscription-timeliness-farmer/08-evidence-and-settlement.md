# Stage 8 — Evidence and settlement

**Question:** over a fixed-seed 365-day year, is there observable evidence that paid fidelity/timeliness landed?

**Source-verified assessment — the mechanics are live; the requested A/B was not executed.** No `bun` binary is available in this shell, so no `--seed 1` dispatcher run was performed and no "before/after" numbers are claimed. The observable surface an operator should compare is:

- `get_subscriptions` → `noiseMultiplier`, covered source ids;
- `get_advice` → `observationFidelity`, `observation.value`, `errorBand`, `lagDays`, `subscriptionWaiver`, `costCents`, `signalRef`/`dueAt`;
- `scout_field_visit` → `noiseMultiplier` and the stored `observation`;
- `sell_spot` ledger memo → `adviceSaleMemo` with the bounded price factor.

All of those fields are wired to the subscription helpers in stages 3–7, so the purchase is not cosmetic. The one substantive gap is that non-market topics never stage a delivered signal (stage 5).

**Verdict:** functional with the topic-scope gap. **Fix:** implement the stage-5 fix, then archive a fixed-seed A/B comparing the fields above with and without `subscribe`.
