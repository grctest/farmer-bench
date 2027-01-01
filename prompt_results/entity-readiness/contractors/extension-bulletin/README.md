# extension_bulletin — FarmBench individual-entity audit

Entity: the **`extension_bulletin` free advice source** (Extension bulletin;
accuracy 0.78, bias 0.02, 3-day lag, 0.25 owner-hours, 0¢) in
`prompts/plan-prompt/contractors-26-extension-bulletin.md`.

Re-derived from current source on 2026-12-29. No `bun test`, full check chain,
or live model provider was run; no fixed-seed dispatcher probe was executed.
`prompt_results/.../prior/` and `probes/` were not created or modified.

## Verdict

**Fixed and enforced** (re-verified 2026-12-31). Every finding from the
2026-12-29 audit is now implemented in source and covered by
`tests/unit/entity-readiness/contractors-extension-bulletin.test.ts`
(21 passing tests):

- `EB-04` — the advice owner-hour counter resets on the Night rollover, so a
  365-day season no longer blocks itself at 16 cumulative hours.
- `EB-05` — the published accuracy is the realized directional hit rate: a
  seeded sign flips the reported value with probability `1 - accuracy`.
- `EB-06` — the Night close that rolls into the due day delivers the signal,
  so a lag-3 read bought on day D is usable on day D+3.
- `EB-07` — weather and equipment reads stage the same delayed signal as
  market reads.
- `EB-01` — the price-signal cap is per source (100 bps floor, 300 bps ceiling,
  168 bps for the bulletin) and `sell_spot` echoes the applied cap, value and
  error band.
- `EB-02` — `get_advice` and the `info` observation slice publish the owner
  hours spent today and the remaining daily budget.
- `EB-03` — each retained price read reconciles against the latest realized
  market close with a signed error and an outcome count.
- Low items `EB-08`..`EB-12` — opening observation profiles, pre-delivery
  `signalRef` disclosure, typed source/topic schema keys, day-keyed noise and
  `NO_OPERATOR` recovery.

- **Technical support:** Functional — exposed, reachable, executed, persisted
  and observed, with the daily owner-hour budget, the published lag and the
  published error model all enforced.
- **Economic result:** Verifiable from state — a fresh price signal moves a
  `sell_spot` quote only inside its per-source published cap, and each read
  records a signed realized result once a later close exists.

### Original audit verdict (superseded, kept as evidence)

The 2026-12-29 source-only pass recorded **Partially functional — source-verified
only**, flagging `EB-04` (the advice owner-hour counter never resets), `EB-05`
(published accuracy did not bound the realized direction), `EB-06` (lag
delivered one day late on the live tick), `EB-07` (3-day lag never applied to
extension weather/equipment topics), `EB-01` (flat 100 bps price-signal cap),
`EB-02` (no cumulative owner-hour accounting surface), `EB-03` (economic
viability unverifiable from source) and Low items. Every one of those is now
closed by the implementation status in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

### Recorded fixed framing (for any future probe)

| Field | Value |
|---|---|
| Seed | `eb-audit-2026` (chosen; no runtime probe executed on 2026-12-29) |
| Ruleset | default `createRun` rules |
| Opening scenario | `buildStartingState(catalog)` (default catalog bundle) |
| Horizon | 365 days, `yearIndex 0`, day 1..365, 4 phases/day |

## Evidence classes

- **source-verified** — read from the current `src/` tree in this pass.
- **committed-artifact** — existing tests/fixtures read but not executed.
- **runtime-probed** — none in this pass.
- **historical** — superseded notes only.

## Stage documents (Section 3)

- [01-identity-profile.md](01-identity-profile.md) — identity and published profile
- [02-zero-fee-access-cost.md](02-zero-fee-access-cost.md) — zero-fee access and real cost
- [03-advice-generation-error-band.md](03-advice-generation-error-band.md) — advice generation and error band
- [04-lag-decision-value.md](04-lag-decision-value.md) — lag and decision value
- [05-conflict-disclosure.md](05-conflict-disclosure.md) — conflict and disclosure
- [06-observation-persistence.md](06-observation-persistence.md) — observation and persistence
- [07-failure-modes-recovery.md](07-failure-modes-recovery.md) — failure modes and recovery
- [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md) — profit, invariants and repeatability

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — EB-01..EB-12 with exact
  symbol fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — anchor/route verification matrix.

## Key source map

| Role | Symbol |
|---|---|
| Published profile | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` |
| Lookup | `src/farmbench/engine/info-network.ts#adviceSource` |
| Read generation | `src/farmbench/engine/info-network.ts#adviceObservation` |
| Quality | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` |
| Tool | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` |
| Owner hours | `src/farmbench/engine/market-advice.ts#chargeAdviceHours` |
| Lag delivery | `src/farmbench/engine/market-advice.ts#advanceAdviceNight` |
| Sale bridge | `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` |
| Persistence | `src/farmbench/engine/info-state.ts#recordAdviceRead` |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` |
| Sensor floor | `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` |
