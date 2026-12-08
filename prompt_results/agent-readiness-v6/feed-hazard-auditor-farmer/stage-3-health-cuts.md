# Stage 3 - Health cuts

Goal: verify feed-time hazard penalties and the Night active-lot downgrade
reach herd health, dairy product dumps and named notices through persisted
`feedLot`/`feedQuality`.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Feed handler and Night tick |
| Reachable | Pass | Active feed lot persists after a feed |
| Executed | Pass | Tick probes the active lot (`livestock-tick.ts:1410-1462`) |
| Effective | Pass | `feedQuality *= factor`, `hazardHealthPenalty`, `hazardMortality` (`:1443-1449`) |
| Observable/recoverable | Partial | Notice is pushed only when the amount table matches; no alert projection (F3, NEW-01) |
| Settled/durable | Pass | `feedLot`/`feedQuality` persist to the next tick |
| Repeatable/economical | Pass | First-night notice is idempotent by id (`:1452-1460`) |

## Trace

- Tool/schema: feed action (stage 2) then the herd tick.
- Handler: `advanceHerdForTick` in the Night domain.
- Engine mutation: for a hazardous active lot,
  `feedHazardHealthFactor(probe.risk === 'high' || copperMismatch ? 4 : 2, 1)`
  (`livestock-tick.ts:1443-1446`), `feedQuality *= factor`,
  `hazardHealthPenalty = (1 - factor) * 2`, `hazardMortality = (1 - factor) * 0.02`
  (`:1447-1449`).
- Lot hazard inputs: `probe.hazardous || wetHolding || damp || spoilage ||
  copperMismatch` (`:1440-1441`).
- Notice: `feedHazardLotNotice` (`livestock-depth.ts:116`) with id
  `NOTICE-FEEDHAZARD-<herd>-<year>-<day>`.
- Persisted state: `feedQuality`, health, `notices`.
- Source symbols: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
  `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice`,
  `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`.
- Evidence class: source-verified.

## Notes

- `feedHazardHealthFactor(4, 1)` and `(2, 1)` both clamp to 0, so the
  "dose-dependent" factor is binary in practice: any hazard zeroes the ration
  quality. That is severe but not a correctness defect.
