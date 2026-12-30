# Stage 1 — Orientation

**Question.** Do the status and offer surfaces disclose the offerings, the
season window, the headcount gate and the non-crop policy requirement?

**Status: works with disclosed gaps** (`source-verified`, `runtime-probed`).

## What the agent can see

- `lat.md/enterprise-economics.md#Diversified enterprises` states that
  `AGRITOURISM_OFFERINGS` publishes seasonal offerings and that
  `hostAgritourism` gates on season and daily headcount and requires an active
  non-crop policy above 20 heads.
- The observation carries `catalogues.agritourismOfferings` built from the same
  catalogue (`src/farmbench/engine/observe.ts`): `id`, `label`,
  `pricePerHeadCents`, `labourMinutesPerHead`, `maxHeadsPerDay`,
  `seasonStartDay`, `seasonEndDay`, `standingDelta`.
- `get_enterprise_status` republishes the identical map as `offerings`
  (`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`),
  together with the stored `diversified.events`, so the agent can read back what
  it hosted.

Probe (`SEED=1`, clock day 200 morning):

```
STATUS_OFFERING_U_PICK {"id":"u_pick","label":"U-pick day","pricePerHeadCents":1800,
 "labourMinutesPerHead":6,"maxHeadsPerDay":60,"seasonStartDay":150,
 "seasonEndDay":280,"standingDelta":1}
```

## What is missing from the status surface

1. **The 20-head non-crop policy gate is not disclosed** by
   `get_enterprise_status`, the observation catalogue or the tool description.
   It is only published indirectly: `get_profit_levers` with
   `{ focus: "agritourism" }` returns
   `{"tool":"offer_agritourism","requires":"non-crop cover above 20 heads"}`,
   sourced from `src/farmbench/engine/profit-opportunities.ts` (`PROFIT_OPPORTUNITIES`).
2. **The per-head liability exposure is not published anywhere.** The gate
   compares `sumInsuredCents` to `heads × AGRITOURISM_LIABILITY_CENTS_PER_HEAD`
   (25,000 cents, `src/farmbench/engine/programs.ts`), but an agent that hits
   `INSURANCE_REQUIRED` receives only `{"enablingTool":"enroll_non_crop_policy"}`
   — it has to guess the sum insured and can fail the gate repeatedly.
3. **The economic cap is invisible before the call.** `hostAgritourism` pays
   `min(cappedAncillaryIncomeCents(gross, phase), remainingPhaseCap, seasonRemaining)`
   where `cappedAncillaryIncomeCents` uses
   `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`
   (morning 6,000 / afternoon 9,000 / evening 4,500 cents) and a 4,000,000-cent
   season ceiling. No status field, observation field or tool description
   mentions either cap.
4. **The daily caps are unpublished.** `MAX_AGRITOURISM_HEADS_PER_DAY` (80),
   `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8) and the shared
   `SUSTAINABLE_DAILY_HOURS` (10) budget only surface in refusal payloads.
5. **No in-season indicator.** `get_enterprise_status` returns the raw season
   bounds but does not say `inSeason: true/false` for the current clock day, and
   there is no seasonal-open notice. The agent must compare `clock.day` itself.

## What works

- The offering catalogue, season bounds and per-event head caps are published
  on both the observation and the status tool.
- The clock is a four-phase, 365-day clock; `offer_agritourism` is registered
  with `phase: 'M/A/E'` and the dispatcher refuses a night call with
  `PHASE_NOT_ALLOWED` (`enablingTool: "advance_one_day"`), so the phase window
  is enforced before the engine runs.

## Fix

Add a small `agritourism` block to `get_enterprise_status` (and the
observation catalogue) that publishes, per offering: `inSeasonToday`,
`headsRequiringPolicy` (20), `liabilityCentsPerHead` (25,000), the current
phase/season remaining ancillary room, and the shared daily head/hour caps. This
is one read-only projection over existing constants; no new authority is needed.
