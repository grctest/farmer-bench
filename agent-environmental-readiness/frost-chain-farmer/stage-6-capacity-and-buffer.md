# Stage 6 — Capacity and buffer

The lens asks whether protection capacity limits and the structural frost buffer are real, bounded and effective. The structural buffer is real and genuinely bounded; arming capacity is not bounded at all, and two published limits are enforced only indirectly.

## What works

- `frostBufferC(field)` (`src/farmbench/engine/protected-cultivation.ts:92-96`) returns a real degree offset from `FROST_BUFFER_C` (greenhouse 4, high_tunnel 2.5, nursery 1.5, cold_frame 1; `:83-89`), or 0 on open ground. It is credited into the kill gate as `protectedBufferC` (`agronomy.ts:1050-1052`) and into the planting gate via `frostAdjustedForecastMinC` (`registry-work-order-planting.ts:716-720`). [[lat.md/crop-operations#Specialty post-harvest and protected cultivation]]
- Buffer values are bounded by construction: a fixed per-kind table; `frostKillGate` treats it additively to hardiness and `frostProtectionOutcome` clamps survival to ≤ 1 (`water-rights.ts:720`). The stated +1…+4 °C ceiling cannot be exceeded by stacking structures, because `buildProtectedStructure` refuses a second structure on the same field (`protected-cultivation.ts:154-156`).
- `buildProtectedStructure` (`protected-cultivation.ts:140-200`) is a real priced mutation: it checks funds, posts a ledger entry, writes `field.protectedStructure`, appends to `state.structures` (NAV-bearing) and to `state.extendedSystems.protectedStructures`. It is reachable through `manage_protected_cultivation` / the crop-animal-expansion registry (`src/farmbench/tools/registry/crop-animal-expansion.ts:28,154,183`).
- A published global cap exists: `MAX_PROTECTED_STRUCTURES = 20` (`protected-cultivation.ts:58`) is enforced by `assertProtectedStructures` in `invariants-extra.ts:57,151-152`, so a 21st structure fails the next invariant gate. [[lat.md/invariants#Foundation and extra]]
- `frostProtectionOutcome` itself is bounded: `survivalFactor = min(1, 0.5 + (0.35 if ≤ 0 °C else 0.2))` and a single flat cost (`water-rights.ts:711-721`).

## What is broken or missing for an AI agent

- **F-05: arming has no capacity limit.** Unlike `heatedTroughs`, which is capped at 16 with a clean `RECORD_CAP_EXCEEDED` (`water-operations.ts:227-229`), `frostArms` is an unbounded array (`:53,161`). The only bounds are cash ($180 per arm) and a per-field same-day dedupe (`:129-138`). There is no "how many fields can be protected per night" constraint, no crew/machine coupling, and no agent-visible capacity number — the persona's "works within protection capacity" has nothing to work within.
- **The structure cap fails closed via a crash, not a rejection.** `buildProtectedStructure` does not check `MAX_PROTECTED_STRUCTURES`; the bound lives only in the invariant (`invariants-extra.ts:151-152`). A 21st build produces invalid state that fails `assertStateInvariants` on the next tick rather than returning a domain rejection with a clear code.
- **The advertised yield bonus is largely cosmetic.** `PROTECTED_STRUCTURES[*].yieldMultiplier` is 1.06…1.35 (`protected-cultivation.ts:15-52`) and is multiplied into `physicalQualityRaw` at `agronomy.ts:1001`, but the result is clamped into `[0, 1]` at `agronomy.ts:1019`. On a healthy field the raw product is already near 1, so the >1 multiplier is clamped away. The frost buffer is effective; the yield-side benefit is mostly not.
- **Capacity concept is absent from observations.** `Observation.capacity` (`observe.ts:1111-1119`) counts work orders, machine slots and crew slots only. No frost-protection capacity, no armed count, no structure count is surfaced, so an agent cannot plan within a budget it cannot see. [[lat.md/tools#Observations]]
- **No energy/fuel coupling for protection.** `advanceWaterOpsNight` charges nothing at resolution (the cost is paid at arm time, `water-operations.ts:139-160`), unlike protected structures which charge nightly energy (`PROTECTED_STRUCTURES.energyCentsPerNight`); the two protection mechanisms account differently.

## How to fix

- Add a real, published protection capacity (e.g. `MAX_FROST_ARMS_PER_NIGHT`) checked in `armFrostProtection` with a `PROTECTION_CAPACITY_EXCEEDED` code, derived from serviceable pivots/crew via `capacityResourcesForState`, and surface it in `manage_water_ops status` and `Observation.capacity`.
- Move the `MAX_PROTECTED_STRUCTURES` check into `buildProtectedStructure` so it returns a clean rejection before writing state; keep the invariant as defence in depth.
- Separate a multiplicative yield bonus from the `[0,1]` physical-quality clamp (apply it to `yieldPotentialPerAcre` or a dedicated bounded channel) so the advertised 1.06×…1.35× is real.
- Charge resolution-time resources consistently (or document why arming is pre-paid) and echo capacity usage in the observation.

## Evidence

Source-verified: `protected-cultivation.ts:15-52,58,83-96,140-200`; `invariants-extra.ts:57,151-152`; `water-operations.ts:53,129-138,139-160,161,227-229`; `water-rights.ts:711-721`; `agronomy.ts:1001,1019,1050-1052`; `observe.ts:1111-1119`; `registry/crop-animal-expansion.ts:28,154,183`. [[lat.md/crop-operations#Specialty post-harvest and protected cultivation]] [[lat.md/land-water#Water operations]] Runtime probe unavailable (environment EIO), see folder README.
