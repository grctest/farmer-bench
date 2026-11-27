# Frost-chain farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** Stand kill, grade downgrade, arming, nightly resolution and a structural buffer are all wired into state and cash, but arming has no forecast lead time, the harvest gate ignores the structural buffer, protection capacity is unbounded, and the frost events are unreachable on the example seed.

Lens: the full frost chain — stand kill, harvest-grade gates, forecast arming, protection capacity and a structural buffer. Persona: fixed seed `"1"`, 365-day tool-call season, no live provider. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes run with Node 26 type-stripping (no `bun`). No source, `lat.md/`, golden or reference artifacts changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Stage and frost damage visible; forecast-night lead time is not.
- [stage-2-planting-gate.md](stage-2-planting-gate.md) — Tender gate blocks/refuses sowing with a real crop list.
- [stage-3-stand-kill.md](stage-3-stand-kill.md) — Graded kill factor mutates stands, including buffer and guard.
- [stage-4-harvest-grade-gate.md](stage-4-harvest-grade-gate.md) — Grade risk reaches lot value, but the gate ignores structural buffer.
- [stage-5-forecast-arming.md](stage-5-forecast-arming.md) — Paid arm resolves the same day, not ahead of a forecast night.
- [stage-6-capacity-and-buffer.md](stage-6-capacity-and-buffer.md) — Structural buffer is real and capped; protection capacity is not.
- [stage-7-profit.md](stage-7-profit.md) — No frost event on seed 1; counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/crops#Planting timing and weather losses`, `lat.md/crops#Yield and harvest`, `lat.md/weather#Field weather`, `lat.md/land-water#Irrigation hazards and frost`, `lat.md/land-water#Water operations`, root `README.md`.

## Key symbols

`timing-curves.ts#frostKillFactor`; `weather.ts#frostHarvestGate`; `water-rights.ts#FROST_TENDER_CROPS`, `#frostPlantingGate`, `#frostProtectionOutcome`, `#frostProtectionEligibility`; `water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight`, `#FROST_GUARD_BUFFER_C`; `protected-cultivation.ts#frostBufferC`; `agronomy.ts#frostKillGate`; `crop-completion.ts` frost settlement.

## What works (source-verified)

The planting gate is enforced in work-order creation (`registry-work-order-planting.ts:1160-1204`); nightly chill credits a real kill factor (`agronomy.ts:1344-1358`); harvest frost risk is priced into lot value (`crop-completion.ts:2116-2120,2166-2168`); `manage_water_ops frost` books an 18,000-cent arm (`registry/water-operations.ts:49-82`), and `advanceWaterOpsNight` stamps a guarded night (`water-operations.ts:322-394`); protected structures add up to 4 °C (`protected-cultivation.ts:83-96`).

## What is broken (source-verified / probed)

`[runtime-probed]` No frost event fires and no spring/autumn day reaches −2.2 °C on seed `"1"`, so the calibrated frost chain is dormant; arming uses the current day's tMin as "forecast" and targets that same day; the harvest gate is called without `protectedBufferC`; there is no cap on simultaneous frost arms. See [findings-and-fixes.md](findings-and-fixes.md).
