# Stage 5 - Forecast arming

Lens: can the agent arm protection ahead of a cold night, and does the night
advance consume it correctly? Evidence is **source-verified**; no runtime probe.

## What works

- `src/farmbench/engine/water-operations.ts#armFrostProtection` (lines 354-459)
  books a priced Evening arm: 18,000 cents via `pay(...)` to `crop_protection`
  (`FROST_PROTECTION_COST_CENTS`, `water-rights.ts` line 1382), refuses
  insufficient cash, an already-armed field for the same night
  (`ALREADY_CONTAINED`), a full night (`CAPACITY_EXCEEDED`) or a full record set
  (`RECORD_CAP_EXCEEDED`), and stores target year/day plus the crop and forecast.
- `manage_water_ops action:frost` (`registry/water-operations.ts` lines 106-168)
  is the public entry (phase M/A/E), gated by
  `frostProtectionEligibility` (tender standing crop, forecast within
  hardiness + 3 C).
- `#advanceWaterOpsNight` (lines 463-541) resolves due arms at Night against the
  seeded `tMinC`, marks them resolved, stamps the field guard and publishes a
  `FROST_PROTECTION_RESULT` notice.
- Capacity is real and visible: `MAX_FROST_ARMS_PER_NIGHT = 4` (line 76),
  enforced per target night, reported in the arm result (`capacityUsed`,
  `capacity`) and in `action:status` (`frostArmCapacity`).
- Record retention is bounded: `retainedFrostArms` prunes resolved/expired arms
  (lines 345-351, 470-478) and `MAX_FROST_ARM_RECORDS = 24` (line 78) is
  mirrored by the state invariant (`invariants-extra.ts` line 1340). The former
  M3 finding is **resolved**.

## Gaps for an agent

- **Consumption is one night late.** The arm resolves against day D's
  temperature but the guard is read by agronomy on day D+1 (H1, stage 3).
- **A weaker arm can be paid for and discarded.** If yesterday's guard is
  stronger than tonight's outcome, `advanceWaterOpsNight` keeps the old stamp,
  marks the new arm resolved and still publishes the notice; the new guard is
  never read (N2).
- **Two arms for one field on one day collide on id** (`FROST-<year>-<day>-<field>`,
  line 428) and fail the Night invariant on duplicate ids (N8).
- **Eligibility ignores stand stage**, so an arm on a failed or mature stand
  costs 18,000 and can never matter (N4).
- No cancel action: an arm for a future day is sunk even if the forecast warms,
  and `action:status` counts capacity only for today's target, not future-dated
  arms (Low).

## Verdict

**Reachable and functional as a purchase**, but the night consumption has an
off-by-one, a silent discard case and an id-collision crash path; the former
record-growth problem is fixed.
