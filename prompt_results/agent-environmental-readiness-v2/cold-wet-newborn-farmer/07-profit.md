# Stage 7 — Profit

Does a fixed-seed 365-day year reward protecting young stock and punish neglect through losses, or is neonatal protection cosmetic?

## Assessment

**Consequential but coarsely settled.** Protection is not cosmetic:

- Cold-wet exposure cuts health, gain and yield and kills newborn head (`src/farmbench/engine/livestock-husbandry.ts:566-593`).
- Brooder and creep faults add mortality (`:452-483`).
- Losses are real head and book value (`src/farmbench/engine/livestock-tick.ts:946-948`; `src/farmbench/engine/livestock.ts:555-569`).
- Protection decisions are persisted state (`shelterKind`, `brooderTempC`, `creepZoneWarmed`) that the assessments read.

So a protected herd should retain more young stock and value than a neglected one.

## Where the edge leaks

- **Brooder loss scales with total head** (`livestock-husbandry.ts:467`), so the cost of a brooder fault is not proportional to the protected cohort; a large flock can be punished far more than its chicks, or the per-chick cost is diluted in a small one.
- **Herd-level creep warmth** (`:477`) means investment in a creep zone for one cohort is either applied to all or averaged away; tracked cohorts cannot show differentiated returns.
- **Bedding readout inconsistency** (`observe-alerts.ts:1641` vs `livestock-husbandry.ts:704`) can mislead the agent into bedding too early or too late, changing cost without changing the settled protection.
- **Fabricated brooder temperature** (`livestock-husbandry.ts:458-463`) means a cold day can trigger brooder spending even when no brooder exists, or hide a hot brooder.

## Evidence

- `src/farmbench/engine/livestock-husbandry.ts:452-483`, `:566-593`
- `src/farmbench/engine/livestock-tick.ts:946`
- `src/farmbench/engine/livestock.ts:555`
- `src/farmbench/engine/observe-alerts.ts:1639`
