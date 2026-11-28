# Stage 4 — Cap computation

Is the phase cap applied to every call, and does it reflect the documented phase rules?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: published per-phase caps; evening 4,500¢, night 3,000¢.

## Source-verified

- `src/farmbench/engine/ancillary-income.ts#PHASE_CAP_CENTS:22-27` = morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000; `phaseAncillaryCapCents:46-52` is the single authority. **[source-verified]**
- Live path: `finance.ts:2149` calls it each time; `cappedAncillaryIncomeCents:72-80` clips gross, and `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)` at `:2156-2159`. **[source-verified]**
- `finance.ts:2118-2120` remaps `night` to `evening`, so the published night cap of 3,000¢ is unreachable from this tool (F3). **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`phaseAncillaryCapCents` for morning/afternoon/evening/night → `[6000, 9000, 4500, 3000]`; `cappedAncillaryIncomeCents(20000,'morning') → {incomeCents:6000, capped:true}`.
