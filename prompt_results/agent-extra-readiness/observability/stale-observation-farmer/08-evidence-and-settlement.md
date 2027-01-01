# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that freshness is
distinguishable, or is the mechanic cosmetic?

## What the docs promise

- `lat.md/information-programs.md#Information dating`: artifacts carry their
  own date arithmetic so staleness is explicit; `infoNotExpired` is the shared
  predicate.
- `lat.md/crops.md#Precision imagery and decision support`: fresh readings can
  drive real per-zone irrigation multipliers; `imageryAlerts` surfaces stale
  readings.

## What the code does (source-verified)

- Freshness is **derived**, not persisted: an `ImageryOrder` stores
  `orderedYearIndex`, `orderedDay`, `validUntilDay`, `validUntilYearIndex`
  (`engine/imagery.ts:200–210`) but no `stale` flag. Moving the clock alone
  changes no state; the observation computes `fresh` / `daysToExpiry` /
  `enablingTool` (`observe-views.ts:4868`) and the alert list
  (`observe-views.ts:7618`).
- Freshness has **settlement consequences**:
  - `applyImageryPrescription` refuses stale readings and, when fresh, writes
    real per-zone `variableIrrigation` factors and charges 45,000 cents
    (`engine/imagery.ts:264–345`; `water-rights.ts:1890` settles them), so a
    stale reading cannot alter irrigation;
  - `ecosystemImageryEvidence` (`engine/ecosystem-markets.ts:498`) accepts only
    a same-year, `imageryFresh` order for `remote_sensing` programmes;
    without one, verification applies a 5% measurement-uncertainty floor
    (`ecosystem-markets.ts:720`).
- There is no ledger or notice event at the moment a reading expires; expiry is
  time-derived and the evidence surface is the observation/status alert plus
  the rejection code.

## Evidence (`--seed 1`)

Committed reference artifact (`docs/reference/scripted-year-baseline.json`),
seed 1 attempt:

```
outcome: completed
openingNavCents: 35110638
terminalNavCents: 12064668
profitCents: -23045970
profitable: false
harvestedCropLots: 0
finalHash: 362bcd64…
```

Its `mechanicScenarios` list has 12 scenarios (sales, futures, grade,
specialty, certification, auction, resale, land sale, energy, custom hire,
forage) and **none** exercises imagery or sensors (`probe-07`:
`imageryOrSensorScenarios: []`).

Determinism (`probes/probe-07-evidence-settlement.seed1.out`): two independent
seed-1 runs ordering satellite NDVI on day 1 produce identical values
(`vigour 0.03`, `moisture 1`, `nitrogen 0.529`), `confidence 0.808` and
`expiresAt` day 15.

Live loop (`probes/probe-06-live-day-loop.seed1.out`, no clock injection):
ordering on day 1 and walking the public phase/sleep tools to day 16 shows the
full transition sequence (fresh → 2-day warning → expiry day fresh → stale)
with the alert and `fresh` flag changing on the boundary.

Clock-injected state (`probes/probe-07-evidence-settlement.seed1.out`): moving
the clock to day 20 leaves the persisted order byte-identical
(`stateUnchangedByClockMove: true`) while the observation reports
`fresh: false, daysToExpiry: -5, enablingTool: order_imagery` and a `medium`
stale alert.

## Year-scale limitation

A full 365-day live dispatcher run is not feasible in this environment (~10 s+
per simulated day → ~1 h for a year). The audit therefore uses a live 15-day
loop, clock-injected seed-1 boundary states, and the committed reference
artifact. See [verification.md](verification.md).

## Verdict

**Partial pass.** Freshness is observable, deterministic and
decision-relevant (it gates a paid VRI mutation and an ecosystem-credit
uncertainty floor), not cosmetic. However, the committed seed-1 reference
year contains no imagery/sensor scenario, so there is **no year-scale
settlement trace** for this mechanic (**F6**). The 15-day live loop plus the
injected boundaries demonstrate the transition semantics.



## Post-fix status (2026-12-31)

F6 is implemented: `docs/reference/scripted-year-baseline.json` now includes
the seed-1 `imagery_freshness_lifecycle` mechanic scenario (order day 1, alert
window day 13, prescription OK day 15, `PRECONDITION_FAILED` day 16). The
full-year artifact was not regenerated; only the new scenario row and band were
appended.
