# Neighbour orchard (Orchard Ridge) — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — (Low) — NAV prices neighbour standing but donated points are neutralised without disclosure.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`neighbours.json`, `reputation.ts` constants, `food-safety.ts`).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; `neighbour-orchard` (45 acres pumpkin, 1.2 km east, `sensitive_crop:true`); agent discovers it, trades, watches standing and checks the spatial consequence.
- Horizon: 365-day crop year / 1460 phase ticks; second-year paths source-only.
- Evidence: all material claims **source-verified** by direct reads of current `src/`; runtime **not re-probed**; prior reports **historical**/**committed-artifact** leads only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-1-identity-and-catalog.md` | Fully functional |
| 2 Discovery and interaction | `stage-2-discovery-and-interaction.md` | Mostly functional |
| 3 Standing and effect | `stage-3-standing-and-effect.md` | Mostly functional |
| 4 Spatial and setback interaction | `stage-4-spatial-and-setback.md` | Partially functional |
| 5 Reputation consequences | `stage-5-reputation-consequences.md` | Mostly functional |
| 6 Observation and alerts | `stage-6-observation-and-alerts.md` | Mostly functional |
| 7 Failure modes and recovery | `stage-7-failure-modes-and-recovery.md` | Partially functional |
| 8 Profit, invariants, repeatability | `stage-8-profit-invariants-repeatability.md` | Not verifiable (source-only) |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| NB-01 | Medium | Generic `trade_with_neighbour` accepts non-commercial neighbour kinds |
| NB-02 | Low | Drift exposure for sensitive/water/town neighbours is unconditional (distance only weights risk) |
| NB-03 | Low | NAV prices neighbour standing but donated points undisclosed / NAV claim misleading |
| OR-01 | Low | `neighboursForCrop` has no live caller (crop-specific match never resolved by a tool) |

## Now-fixed items

None. All four still reproduce against current source. See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — (Low) — NAV prices neighbour standing but donated points are neutralised without disclosure.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `NB-03` — Low — Low — (Low) — NAV prices neighbour standing but donated points are neutralised without disclosure

Resolved since the prior audit:

- `NB-01` — **Resolved:** `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds`
- `NB-02` — **Resolved:** drift exposure is now kind/bounded by `neighbourWithinDriftDistance` and `DRIFT_KIND_MAX_DISTANCE_KM` (`community.ts:576-611`), with `driftExposureForPlacement` (`apiary-quality.ts:740`) and `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (`certifications.ts:303`)
- `OR-01` — **Resolved:** `neighboursForCrop` is called by the public spray-condition tool at `tools/registry/community.ts:1765`

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
