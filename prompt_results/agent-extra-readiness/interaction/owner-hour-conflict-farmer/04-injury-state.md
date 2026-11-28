# Stage 4 — Injury state

Does an owner-injury seam or `ill` lifecycle status mark the owner unavailable?

## Intent (docs)

`lat.md/community-welfare.md#Owner wellbeing`: `isOwnerAvailableForWork` is the single availability decision — genuine illness, injury, retirement or death block work.

## Source-verified

- `src/farmbench/engine/owner-health.ts#isOwnerAvailableForWork:21-38` blocks retired/deceased, `ill` with `illnessDaysRemaining > 0`, and injury with `unavailable === true && recoveryDaysRemaining > 0`. **[source-verified]**
- `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:419-425` now returns `!isOwnerAvailableForWork(seam, lifecycle)`. **[source-verified] [committed-artifact d65e9624]**
- Live callers of `isOwnerUnavailable`: `scheduler/index.ts:279,800,1887`, `tools/registry-work-order-activation.ts:266`, `tools/registry/labor.ts:562,830`, `runner/scripted.ts:708`. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

```
const injured={unavailable:true,recoveryDaysRemaining:5}, recovered={unavailable:true,recoveryDaysRemaining:0};
isOwnerAvailableForWork(injured) → false; recovered → true;
isOwnerUnavailable(injured) → true; recovered → false;
isOwnerUnavailable(seam) === !ownerAvailableFromState({extendedSystems:{ownerInjury:seam}}) → true (both cases)
```

## Verdict

**Now fixed.** The two predicates agree; the earlier "divergent availability authorities" finding is resolved. The recovered-but-flagged owner is correctly available on both paths.
