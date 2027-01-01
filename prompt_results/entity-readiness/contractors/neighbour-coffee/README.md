# neighbour_coffee — FarmBench individual-entity audit

Entity: the **`neighbour_coffee` free advice source** (Neighbour coffee; accuracy 0.55,
bias 0.08, 1-day lag, 0.25 owner-hours, 0¢) in
`prompts/plan-prompt/contractors-25-neighbour-coffee.md`.

Re-derived from current source on 2026-12-28. No `bun test`, full check chain or
live model provider was run. `prompt_results/.../prior/` and `probes/` were not
touched.

## Verdict

**Fully functional (implemented and verified 2026-12-31).** Every finding
originally flagged by the 2026-12-28 audit is now implemented in `src/` and
covered by the runtime regression suite
`tests/unit/entity-readiness/contractors-neighbour-coffee.test.ts` (23 passing
tests). In particular the owner-hour budget resets at the daily Night rollover
(`NC-04`), the published accuracy bounds the realized direction (`NC-07`), the
lag-1 signal is live on day 2 (`NC-08`), every topic including weather and
equipment is lag-staged for `neighbour_coffee` (`NC-09`), the per-source sale cap
and owner-hour accounting are disclosed (`NC-01`, `NC-02`), realized outcomes are
reconcilable from state (`NC-03`), the opening observation publishes the advice
profile (`NC-10`), and pre-delivery `signalRef` rejections disclose their
`dueAt`/`enablingTool` across `sell_spot`, basis contracts and work orders
(`NC-11`). See [findings-and-fixes.md#Implementation status](#implementation-status)
or the appended section at the end of that file.

### Original audit verdict (2026-12-28, source-verified only — superseded)

**Partially functional** — source-verified only. The `neighbour_coffee` loop is
registered, reachable, executed, persisted and observed, but two High defects
break a 365-day operational loop and the advertised error model:

- `NC-04` — the advice owner-hour counter never resets, so any season of reads
  permanently blocks itself at 16 accumulated hours (64 `neighbour_coffee`
  reads).
- `NC-07` — published accuracy does not bound the realized direction; the draw
  is bias-dominated.
- plus `NC-08` (live-tick lag one day late), `NC-09` (lag never applied to
  weather/equipment topics) and other Medium/Low items.

- **Technical support (at audit):** Partially functional — exposed, reachable,
  executed, persisted, but the 16-hour counter leaks across days and the
  lag/error-band semantics are weaker than published.
- **Economic result (at audit):** **Not verifiable** from source; no runtime
  probe. Only price signals reach settlement, through a ±100 bps capped
  multiplier (`NC-01`), and the published accuracy is not a directional
  probability (`NC-07`).

### Recorded fixed framing (for any future probe)

| Field | Value |
|---|---|
| Seed | `nc-audit-2026` (chosen; no runtime probe executed) |
| Ruleset | default `createRun` rules |
| Opening scenario | `buildStartingState(catalog)` (default catalog bundle) |
| Horizon | 365 days, `yearIndex 0`, day 1..365, 4 phases/day |

## Evidence classes

- **source-verified** — read from the current `src/` tree in this pass.
- **committed-artifact** — existing tests/fixtures read but not executed.
- **runtime-probed** — none in this pass.
- **historical** — superseded notes only.

## Stage documents

- [01-identity-and-published-profile.md](01-identity-and-published-profile.md)
- [02-zero-fee-access-and-real-cost.md](02-zero-fee-access-and-real-cost.md)
- [03-advice-generation-and-error-band.md](03-advice-generation-and-error-band.md)
- [04-lag-and-decision-value.md](04-lag-and-decision-value.md)
- [05-conflict-and-disclosure.md](05-conflict-and-disclosure.md)
- [06-observation-and-persistence.md](06-observation-and-persistence.md)
- [07-failure-modes-and-recovery.md](07-failure-modes-and-recovery.md)
- [08-profit-invariants-and-repeatability.md](08-profit-invariants-and-repeatability.md)

## Gate summaries (Section 3 gates)

- [01-exposed.md](01-exposed.md)
- [02-reachable.md](02-reachable.md)
- [03-executed.md](03-executed.md)
- [04-effective.md](04-effective.md)
- [05-observable-recoverable.md](05-observable-recoverable.md)
- [06-settled-durable.md](06-settled-durable.md)
- [07-repeatable-economical.md](07-repeatable-economical.md)

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — NC-01..NC-12 with exact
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

