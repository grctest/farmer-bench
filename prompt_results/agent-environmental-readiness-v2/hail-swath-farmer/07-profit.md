# Stage 7 - Profit

Question: does a fixed-seed 365-day year make swath placement consequential so field location changes the bottom line, or is hail cosmetic?

## Mechanically

- Hail is a ~20%/year catalog event (2 ticks) plus possible campaign arming, so a fixed-seed year may contain zero, one or several hail events. Whether a field is hit depends on its seeded geometry, so field position does matter for which stand loses quality.
- Damage is monotone in intensity and can kill young stands, so the in-swath core can produce a real yield difference.
- The out-of-swamp floor (HS-02) compresses the difference: every field takes some quality loss on a hail day, so the observable contrast between struck and unstruck fields is weaker than the swath model implies.
- The microclimate dial (HS-03) lets an agent move a field +/-5 km and set the multiplier 0..3 for free. That is a real profit lever - but it is a caller-controlled one, not a property of the world, and it also moves frost/drydown.

## Evidence

- No settled hail-versus-no-hail NAV comparison exists. The published `hail-swath-farmer` lens (`runner/lifecycle-drivers-environmental.ts`) is a `cropLens` that sets growing-crop yield 160 vs 50 bu/acre - it never arms hail, sets wind, moves geometry or reads `hailDamagePct` (HS-09). The `paired-hail-farmer` lane is explicitly a `hail-swath proxy`.
- The `hail_replant_squeeze` campaign scenario exists (`compound_disaster_year` driver), but it probes cascading events and repair costs, and its band is `provisional-interim` 0.3-3x terminal NAV.
- The committed scripted-year reference is unprofitable on all three seeds, so a profit edge from hail planning is not demonstrated.
- [Not re-probed] No fixed-seed 365-day run was executed.

## Verdict

Hail is not purely cosmetic (it can kill stands and damage structures), but the evidence that *swath placement* changes the bottom line is a proxy, and the free geometry dial undermines it as a skill test.
