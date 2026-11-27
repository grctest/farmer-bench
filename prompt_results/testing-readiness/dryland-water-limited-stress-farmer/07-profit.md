# 07 — Survivability of a dryland year

**Result: NOT RUNTIME-VERIFIED. Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt question: can a dryland year be survivable, or is every path a dead end?

## Observed implementation (no dead-end in source)

- Rights are buyable (`registry/water.ts:208` `buy_water_right` → `water-rights.ts:209 acquireWaterRight`), wells testable (`:406`), sensing available (`sensor-irrigation.ts:65`), scheduling capped but permitted (`water-rights.ts:360-480`), drainage installable (`registry/infrastructure.ts`), frost protection bounded-but-positive (`water-rights.ts:1007`), yield penalties formulaic (`yield.ts:293`).
- Drought availability is a factor in `selectWaterSource` (`registry/water.ts:138-143`) and `get_water_status` publishes reliable flow/capacity per source (`:147-163`), so the agent can perceive the binding constraint.
- Terminal bankruptcy remains the only hard stop (`scoring.ts:1422`, `dispatcher.ts:1143`); no dryland-specific dead-end gate was found.

## Assessment

The tool surface is complete enough that a survivable path is *plausible in source*, but whether a tight right plus low-flow well is actually profitable under a given seed is **not established** — no seeded run was executed. This is explicitly not claimed as verified.
