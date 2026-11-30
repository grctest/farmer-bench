# Stage 3 — Timed AI (advanced-reproduction farmer)

**Stage verdict: Partially functional.** Night resolution is live and seeded, but year-end clamping (AR-02) and the advisory sire helpers (AR-03) remain.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Night resolves on recorded absolute AI ordinal | `advanceReproductionNight:214` (`now = yearIndex*365+day`, `aiDay = aiYearIndex*365+protocol.aiDay`) | source-verified | pass |
| Conception probability, weather, seeded draw | `livestock-ration.ts#conceptionProbability`; `core/rng.ts#RNG_STREAMS` (`breeding.conception`); `weatherForRunDay` | source-verified | pass |
| Only sets bred if still open | `advanceReproductionNight:230-250` | source-verified | pass |
| Year-end clamp compresses interval | `scheduleSyncProtocol:183` (`Math.min(365, …)`) | source-verified | AR-02 |
| Sire selection/conception helpers advisory, no live caller | `livestock-genetics.ts#syncProtocolSireSelection:775`, `#syncProtocolConception:793`, internal caller `:808`; Night uses `semenSku:'standard'` at `advanced-reproduction.ts:230-244` | source-verified | AR-03 (Medium) |

## Complete trace

- **Public tools:** none during Night; status reflects resolution.
- **Registration / availability:** n/a (Night system pass).
- **Handler → engine:** `advanceReproductionNight:214` → `conceptionProbability` → seeded `uniform` draw → breeding-state mutation.
- **Scheduler / Night caller:** `advanceReproductionNight` runs in the Night system set; weather read from run day.
- **Persisted state / invariants:** `protocol.completed`, herd breeding state; `assertStateInvariants:115`.
- **Observation / alert:** pending/overdue AI alerts; resolved conception reflects in herd status.
- **Ledger / NAV:** no new fee at resolution; booking fee already posted.
- **Repeatability:** one-time completion; a mid-season protocol resolves on its published day.

**AR-03 (Medium):** wire the selected sire SKU into the Night draw through `syncProtocolConception`, or label the helpers explicitly advisory. Positive: a booked heat-tolerant sire changes protocol conception probability. Negative: omitting a sire keeps the `standard` baseline unchanged.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) AR-02, AR-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`. Historical stage analysis above is retained; no runtime probe was run.
