# Stage 1 - Orientation

## What works (source-verified)

- `get_climate` publishes the active regime; `get_field_status` publishes stand stage and weather; `get_apiary_quality` publishes forage, bloom, water and winter-risk state; observation alerts include dearth and water notices.
- Drought severity is a shared engine concept (`src/farmbench/engine/water-rights.ts#droughtSeverityForState`), and the drought event is visible through events.
- Heat risk is visible through the forecast bands and the extreme outlook tool.

## Gaps for an agent

- No apiary-specific "drought severity now / heat at bloom risk" card with an enabling tool; the agent must assemble the regime, event and weather itself (Medium).
- The apiary readout does not show the drought severity input that actually drives its nectar factor (see stage 3) (Medium).

## Verdict

**Exposed and functional** for the raw signals.
