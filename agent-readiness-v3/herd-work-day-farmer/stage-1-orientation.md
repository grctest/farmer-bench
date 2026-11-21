# Stage 1 — Orientation

## Intended behavior

A muster-day manager must see what a muster would learn before booking one: herd weight,
body condition, drench/FEC history and fridge state. The design says `get_herd_status`
publishes each herd's ledger-derived care ages, neglect flag and reasons
(`lat.md/livestock.md#Herds`), `buildObservation` projects fields, herds, alerts and
notices into one view (`lat.md/tools.md#Observations`), and the herd-work seam exposes
sessions, resistance and vaccine efficacy (`lat.md/livestock-systems.md#Herd-work days`).
`herdWorkAlerts` is named as the bridge from the seam into the observation
(`lat.md/livestock-systems.md#Herd-work days`).

## What works now

- `manage_herd_work action=status` is callable with no seam present and returns a stable
  empty shape: `sessions: []`, `drenchResistance: {}`, `fridgeTempC: 4`,
  `fridgeExcursions: 0`, `vaccineEfficacy: 1`, `alerts: []`. This is the
  `herdWorkFor` read fallback in `src/farmbench/engine/herd-work.ts:71-80`, surfaced by
  the `status` case in `src/farmbench/tools/registry/herd-work.ts:111-125`.
- `get_herd_status` reports a condition score, care ledger, withdrawal ticks and disease
  state (`src/farmbench/tools/registry/foundation.ts:142-229`; condition score at
  `:161-163`). Probe: opening `H-001` reported `conditionScore: 5`.
- Once a seam exists, due-session and fridge-excursion alerts reach the consolidated
  observation through `herdWorkAlerts` (`src/farmbench/engine/observe.ts:939`), so the
  agent sees `herdwork:<session-id>` and `herdwork:fridge` notices. The probe confirmed
  both alert ids after the fridge warmed.
- The tool is advertised only when a livestock domain exists
  (`src/farmbench/tools/registry.ts:458-489`, `manage_herd_work` at `:464`), and the
  provider-facing fallback schema carries `action`, `herdId`, `kind`, `day`,
  `sessionId`, `product`, `fecEpg` and `daysSinceFec`
  (`src/farmbench/tools/input-schema-fallbacks.ts:24-155`; JSON entry for
  `manage_herd_work`).

## What is broken or missing now

- **HW-7 (Medium).** Core observation omits the muster facts. `HerdObservation` includes
  `avgWeightKg` only when already set (`src/farmbench/engine/observe.ts:189-206`,
  built at `:684-724`) and does not include `conditionScore`, BCS, `parasiteProgramme`
  FEC, `treatments` or fridge state. Probe: the opening layer herd rendered as
  `{id, speciesId, head, feedReserveKg:0, healthPct:100, waterReserveL:0,
  productUnits:0}` — no weight. `get_herd_status` also omits `avgWeightKg`, FEC and
  treatments (`src/farmbench/tools/registry/foundation.ts:156-229`). Until a weigh is
  run, the agent has no weight to reason about, and must rely on the health-derived
  condition score rather than a weight-derived BCS.
- **HW-12 (Low).** The fridge is only real after a session is booked:
  `advanceHerdWorkNight` returns state unchanged when `herdWork` is undefined
  (`src/farmbench/engine/herd-work.ts:328-336`). A farm that never books a muster day
  reports a permanently perfect 4 C fridge and efficacy 1 forever, so `status` is a
  misleading no-op view before the first booking.

## Exact fixes

1. Extend `HerdObservation` in `src/farmbench/engine/observe.ts:189-206` and the herd map
   at `:684-724` to include `avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[speciesId]` with an
   `estimated` flag, `conditionScore`, a `bcsTrend` summary, `lastFecEpg`/`daysSinceFec`
   from `herd.parasiteProgramme`, outstanding withdrawal ticks, and a compact
   `fridge { tempC, excursions, efficacy }` block. Mirror the same fields in
   `herdStatus` at `src/farmbench/tools/registry/foundation.ts:156-229`.
2. Initialize a default `herdWork` seam when a livestock herd is registered (or make
   `advanceHerdWorkNight` operate on a lazily created seam) so the cold chain is real
   from day 1 regardless of booking (`src/farmbench/engine/herd-work.ts:328-336`).
