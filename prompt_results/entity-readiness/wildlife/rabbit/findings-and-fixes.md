# Findings and fixes — Rabbit pressure (renewed analysis, 2026-11-30 current-source trace)

Scope: only Rabbit pressure. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 3 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### WLD-rabbit-02 — High — High — High — OPEN — seasonal-pressure formula is stale in the prompt

**Current source:** `wildlife.ts:197-224` computes `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−60|/110) × 100)/100` (`:216-221`). Comment `:218-219` rejects a 0.25 baseline; `lat.md/precision-agronomy.md:69-71` documents the same triangular band "with no out-of-season baseline". The prompt's `0.25 + 0.75×…` form is not implemented.
**Fix:** correct the prompt text; do not change the engine.
**Positive regression:** fixed-seed planted host field at day 60 yields the seeded draw rounded to 2 dp.
**Negative regression:** day ≥170 (and, for damage, day >90) yields 0, matching the design doc.

### WLD-rabbit-01 — Medium — Medium — Medium — OPEN — prompt damage cap is stale

**Current source:** `wildlife.ts:147` publishes `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, and the live damage path caps a day's loss at 0.18 (`stage-04-live-damage-path.md`: `Σ pressure × damagePerAnimalDay × remaining`, 3 dp). The prompt's `0.4` is not the implemented value.
**Fix:** correct the prompt text to 0.18; do not change the engine.
**Positive regression:** a high-pressure day-60 field produces damage capped at 0.18.
**Negative regression:** no single-day loss can exceed the published 0.18 cap.

### WLD-rabbit-06 — Low — Low — Low — observation caps are module constants, not state-derived

**Current source:** the 12-record cap, 30-day age filter and 4-control cap are module constants (`wildlife.ts:132,135,141`); the state age filter only narrows the visible set. The prompt calls them "state-derived".
**Fix:** describe the caps as module constants with a state age filter in the prompt.
**Positive regression:** a 13th observation is refused with `RECORD_CAP_EXCEEDED`.
**Negative regression:** observations older than 30 days are excluded from the published read.

### WLD-rabbit-10 — Low — Low — Low — profile display name is plural

**Current source:** `wildlife.ts:69` publishes the display name `Rabbits`, not the prompt's `Rabbit`.
**Fix:** align the prompt's entity display name with `Rabbits`.
**Positive regression:** status reads name the profile `Rabbits`.
**Negative regression:** no alias or duplicate species entry is created by the rename.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| WLD-*-09 / WLD-*-05 (schema / payback enforcement) | previously reported | `install_wildlife_control` declares `advisoryOnly` (`tools/registry/wildlife.ts:111-117`) and passes `requireEconomicPayback: input["advisoryOnly"] !== true` (`:130`), so payback is enforced by default | source-verified |
| WLD-*-03 / WLD-*-04 (threshold / acre scaling) | previously reported | `economicThresholdForSpecies` (`wildlife.ts:310`) is the single authority; `wildlifeTreatmentDecision` (`:333`) reports acre-scaled `preventableLossCents`/`netBenefitCents` | source-verified |
| WLD-*-08 (all-zero scout) | previously reported | `recordWildlifeObservation` (`wildlife.ts:701`) returns unchanged state for an unseamed field with all-zero values | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-rabbit-01 | Medium | OPEN — Medium — Medium — OPEN — prompt damage cap is stale |
| WLD-rabbit-02 | High | OPEN — High — High — OPEN — seasonal-pressure formula is stale in the prompt |
| WLD-rabbit-06 | Low | OPEN — Low — Low — observation caps are module constants, not state-derived |
| WLD-rabbit-10 | Low | OPEN — Low — Low — profile display name is plural |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

