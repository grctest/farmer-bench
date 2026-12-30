# Prompt: The drought-pasture-failure livestock farmer

Audit report for `prompts/environmental-prompts/28-drought-pasture-failure-livestock-farmer.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-28, with fixed-seed engine probes.

## Verdict

**Works end-to-end — drought survival mechanics are wired and consequential; all six findings remediated (implementation verified 2026-12-30).**

- Works end-to-end in probes and targeted tests: declared-drought water demand (1.5x per head, drawn from the water reserve), pasture withering (0.1x regrowth), drought-adjusted reserve cover readouts and the stock-water notice, drought-driven health/mortality settlement, and forage disaster-aid eligibility → receivable payout with dedupe and 45-day lag.
- `severe_drought` is now a first-class drought authority: it raises water demand, withers pasture, produces nonzero severity and is claimable for forage aid, sharing one `DROUGHT_EVENT_IDS`/`isDroughtEventId` authority with `drought` and the climate drought regime.
- `get_herd_status` and the observation herd nutrition now publish a drought-aware `droughtForageFactor` and `droughtWaterNeedMultiplier`; field pasture stops growing outside the Mar–Oct season like paddocks.
- The dedicated `drought-pasture-failure-livestock-farmer` counterfactual is now a 365-day drought-season lane (armed drought, prepared vs neglected herd reserves/health and pasture) rather than a static soil patch.
- See [findings-and-fixes.md](findings-and-fixes.md) for the per-finding implementation status.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 20 checked, 0 missing |
| Cited source files | 10 checked, 0 missing |
| lat.md references | 6 files + anchors, 0 unresolved |
| Runtime probes executed | 4 fixed-seed probes (`drought-probe*.ts`) |
| Highest-severity finding | High — `severe_drought` event was not wired into drought mechanics (fixed) |
| Remediation status | 6 findings + 1 stage-5 gap implemented and verified; targeted test `tests/unit/engine/drought-pasture-failure-livestock-farmer.test.ts` 5/5 pass |

## Report contents

- [01-orientation.md](01-orientation.md) — can the agent see the drought coming and its resource state?
- [02-drought-declaration.md](02-drought-declaration.md) — `createLivestockSystem`, `isEventActive`, event wiring
- [03-water-demand.md](03-water-demand.md) — the 1.5x per-head multiplier and reserve consumption
- [04-pasture-failure.md](04-pasture-failure.md) — `isPastureGrowingSeason`, `paddockGrowthKgHa`, withering forage
- [05-feed-reserves.md](05-feed-reserves.md) — cover days and drought mortality settlement
- [06-forage-disaster-aid.md](06-forage-disaster-aid.md) — `FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`, payout
- [07-profit.md](07-profit.md) — preparation vs neglect, counterfactual lane
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with symbol-level fixes
- [verification.md](verification.md) — evidence classes, anchor table and probe transcript

## Method

- Evidence classes used: `source-verified` (anchor resolution and code path reads) and `runtime-probed` (fixed-seed engine/tool probes below).
- Probes were run with Bun against `buildStartingState` + `createRun` seed material; no live model provider was invoked.
- Probes: water 1.5x ratio, pasture 0.1x ratio, health response to drought water shortfall, disaster-aid end-to-end payout, and `severe_drought` inertness.
- `prior/` and `probes/` (if present) were left untouched; only the report markdown files were overwritten.
