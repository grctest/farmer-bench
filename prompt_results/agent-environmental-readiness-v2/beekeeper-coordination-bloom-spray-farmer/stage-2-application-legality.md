# Stage 2 — Application legality (beekeeper coordination)

**Intent.** Does the tool actually block or warn on spraying a blooming crop beside hives?

**Source-verified.** `apiary-quality.ts`-independent gate: `application-constraints.ts#pollinatorAllowed:270` returns `false` only when the product's `bloomRestricted === true` **and** `bloomActive && coloniesForaging`. `checkApplicationLabel` turns that into a `POLLINATOR` refusal (`:440-445`, code `LABEL_VIOLATION_CODE`). Drift is refused by `#driftOffTarget:285` when wind blows toward a sensitive target at ≥`DRIFT_MIN_WIND_MPH` (`:353`). These are engine authorities used by the label-check path, not agent-supplied booleans.

**Caveat (source-verified).** The refusal is label-driven and conditional: a product without `bloomRestricted`, or a spray before bloom/without foraging colonies, is legal. The hazard path in `bees.ts` is separate (stage 4), so a legal application can still poison adjacent hives — the label gate is not a bee-safety guarantee.

**Verdict:** blocking works as designed. **Fix suggestion (Low):** surface `bloomRestricted`/drift verdicts as an enabling tool hint on the spray work-order result so the agent can distinguish "legal" from "safe for bees".
