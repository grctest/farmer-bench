# extension_bulletin — FarmBench individual-entity audit

Entity: the **`extension_bulletin` free advice source** (Extension bulletin;
accuracy 0.78, bias 0.02, 3-day lag, 0.25 owner-hours, 0¢) in
`prompts/plan-prompt/contractors-26-extension-bulletin.md`.

Re-derived from current source on 2026-12-29. No `bun test`, full check chain,
or live model provider was run; no fixed-seed dispatcher probe was executed.
`prompt_results/.../prior/` and `probes/` were not created or modified.

## Verdict

**Partially functional** — source-verified only. The `extension_bulletin` loop
is registered, reachable, executed, persisted and observed, but two High
defects break a 365-day operational loop and the advertised error model:

- `EB-04` — the advice owner-hour counter never resets, so any season of reads
  permanently blocks itself at 16 accumulated hours (64 `extension_bulletin`
  reads).
- `EB-05` — published accuracy does not bound the realized direction; the noise
  is multiplicative and bias-dominated, so a 0.78-accuracy source never flips
  the sign of its read.
- plus `EB-06` (lag delivered one day late on the live tick), `EB-07` (3-day lag
  never applied to extension weather/equipment topics), `EB-01` (flat 100 bps
  price-signal cap), `EB-02` (no cumulative owner-hour accounting surface),
  `EB-03` (economic viability unverifiable from source) and Low items.

- **Technical support:** Partially functional — exposed, reachable, executed,
  persisted, with the 16-hour counter leaking across days and lag/error-band
  semantics weaker than published.
- **Economic result:** **Not verifiable** from source; no runtime probe. Only
  `price` signals reach settlement, through a ±100 bps capped multiplier
  (`EB-01`), and published accuracy is not a directional probability (`EB-05`).

### Recorded fixed framing (for any future probe)

| Field | Value |
|---|---|
| Seed | `eb-audit-2026` (chosen; no runtime probe executed) |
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
