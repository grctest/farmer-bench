# Stage 5 — Creep zones

**Question:** does `assessCreepZone` give young-stock feed access and shelter, and is the flag reachable?

## Source-verified mechanics

- `assessCreepZone(creepZoneWarmed, pigletsBorn)` (`src/farmbench/engine/livestock-ration.ts:620-636`) returns `CREEP_OK` with zero loss when warmed; `CREEP_CHILLED` with `pigletLossHead = max(1, ceil(pigletsBorn*0.25))` otherwise.
- `herdDiscipline` invokes it only in the `calvedSwine` branch (`livestock-husbandry.ts:465-473`), where `calvedSwine = input.calvedSwine === true && herd.speciesId === 'swine'`, and `input.calvedSwine` is `calved && herd.speciesId === 'swine'` from the tick (`livestock-tick.ts:731`). Piglet head comes from `newbornHeadFor(herd)` (`:132-138`).
- Penalties apply real `headLost` (capped at piglet head), health +1 and a notice (`:467-472`).
- `manage_livestock action=microclimate` accepts `creepZoneWarmed`, so the agent can persist the protection (`livestock.ts:90`).

## Gaps / broken

- Creep assessment fires **only on a natural calving/farrowing tick**. A purchased bred sow, an already-farrowed herd whose `daysSinceBirth <= 7`, or any non-swine young stock gets no creep evaluation even if `creepZoneWarmed === false`. That makes the tool flag inert outside the exact calving tick.
- `newbornHeadFor` falls back to whole-herd head when `newbornHead` is absent, so `ceil(head*0.25)` can overstate losses if the herd includes adults.

**Verdict:** partial — the assessment is real but gated too narrowly for a season-long protection strategy. **Runtime-probed: none.**
