# FarmBench individual-entity audit — `deer` vertebrate pressure (Deer)

**Target.** One entity: `deer` (Deer, peak day 210, spread 150, active days 0–365, 0.045 damage/animal-day). Scope excludes unrelated crops, weather, machinery and finance except where a wildlife action directly depends on them.

**Bottom line.** Seeded pressure, opt-in damage, control purchase, ledger posting, scouting and night alerts are wired in current source, and damage reaches persisted crop quality and lot value. Catalogue discovery, suppression wording, observation freshness and the economic decision are not fully aligned with the contract.

## Persona / evidence policy

- Fixed seed: **1001** (analytical frame only; no runtime result asserted). Ruleset: `standard`. Opening: canonical standard opening (`F-001`, 40 acres, 10,000,000¢ cash). Horizon: 365 days; second season assessed analytically only.
- Design docs read directly: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; `plans/`/`deferred/` not used. `lat search` returned no results (no key); direct reads used.
- Source-first; no prior readiness/copy audit used to establish status.
- Labels: **source-verified** (current `src/`), **committed-artifact** (dated docs only), **runtime-probed** (none), **historical** (none as proof).
- Not done: no `bun test`, no full check chain, no dispatcher probe, no live model provider, no edits to `src/`, `tests/`, catalogs, config or `lat.md/`.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: partially supported.** Three tools registered once, provider-visible, reachable in M/A/E (status `*`), dispatch through validation/normalization/idempotency, post balanced ledger entries and feed `agronomy.ts#fieldPestQuality`. Seam-absent damage is exactly 1. Catalogue discovery, freshness semantics, suppression naming and per-species economics are defective.
- **Economic results: not verifiable (source-only).** On 40 acres, deer fence 208,000¢ / repellent 36,000¢; maximum single-day loss 4.5%; cap unreachable. No `deer` counterfactual or entity profit is published; generic reference profitability is not entity profitability.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | profile live; catalogue unobservable |
| 2 Seeded seasonal pressure | [stage-02-seeded-seasonal-pressure.md](stage-02-seeded-seasonal-pressure.md) | stream-addressed and reproducible; season gaps |
| 3 Economic threshold floor | [stage-03-economic-threshold-floor.md](stage-03-economic-threshold-floor.md) | live damage floor + advisory readout; no install gate |
| 4 Live damage path | [stage-04-live-damage-path.md](stage-04-live-damage-path.md) | seam-absent = 1; damage reaches yield; cap unreachable |
| 5 Control installation | [stage-05-control-installation.md](stage-05-control-installation.md) | cost/cap/decay live; suppression wording inverted |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | noisy bounded sightings and alerts; stale gate absent |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | cash/cap guarded; other guards absent |
| 8 Profit, invariants, repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | invariants hold; entity economics unmeasured |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and positive/negative regressions.
- [verification.md](verification.md) — grep verification of every cited symbol, evidence classes and non-claims.
