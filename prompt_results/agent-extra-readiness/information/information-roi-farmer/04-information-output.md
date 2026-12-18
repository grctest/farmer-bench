# Stage 4 — Information output

**Question:** does `scoutingObservation` produce a result the agent can act on rather than a notice?

Docs: `lat.md/precision-agronomy.md#Scouting`, `lat.md/compliance-trade.md#Application label checks`, `lat.md/tools.md#Observations`.

## What works

- `src/farmbench/engine/scouting.ts#scoutingObservation` returns a typed `ScoutingObservation`: per-analyte `values`, an 80% `errorBand` (1.2816σ), and `precision = max(0.05, 1 - 0.55*noiseMultiplier)`. Noise is focus-specific (`ERROR_PROFILES`), clamped to 0.15–1, drawn from the `advice` RNG stream keyed by `field:focus` via `rngPhaseCoordinate`. It is an observation, not a notice.
- Live caller chain to a real decision: `info-economy.ts#scout_field_visit` invoke (L634–L786) → `createScoutingRecord` (`scouting.ts`, which calls `scoutingObservation`) → `pestTreatmentDecision` (`pests.ts#pestTreatmentDecision`) → `toScoutingObservationState` (`info-records.ts`, stores `treatment`) → `field.scoutingHistory` → `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` → `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` spray invoke (L418–L420, calls `blocked` before `createSprayWorkOrder`) → scheduler work order. A `treatment.treat === false` returns `BELOW_ACTION_THRESHOLD` and refuses the spray; a fresh above-threshold read permits it. This is a real work-order decision with settlement consequences (pest efficacy at harvest).
- `get_scouting_history` (`info-economy.ts` order 81.5) returns paid visits, free walks and `summarizeScoutingHistory` summaries, so the agent can read its own information state.

## What is broken / missing for an AI agent

- A **free** field walk satisfies the same spray gate as the paid visit. `src/farmbench/tools/registry/field-work.ts#scout_field` (order 17.5, name `scout_field`) writes a `source: 'walk'` entry with a `treatment` decision (L916–L955), and `sprayThresholdBlock` accepts both `scout_field` and `scout_field_visit` in `enablingTools` and matches `entry.source === 'walk'` in `matchingScout` (field-work-resistance.ts L137–L150, L165–L218). The paid visit buys lower noise (and therefore a more reliable `treat` decision), not admissibility. The doc "scout-before-spray" requirement is therefore satisfiable for zero cash, which weakens the paid-info ROI story.
- The spray gate returns `ENABLING_TOOL_REQUIRED` with `code: SCOUT_REQUIRED` but the wire code is generic; an agent following only `code` sees `ENABLING_TOOL_REQUIRED`, and must read `data.enablingTools` to learn that two quite different purchases are accepted.

## How to fix

1. Decide the intended policy explicitly. If the paid visit is meant to be the spray authority, tighten `sprayThresholdBlock#matchingScout` in `src/farmbench/tools/registry/field-work-resistance.ts` to require `entry.source === 'sensor'` (or an `uncertainty` floor) and drop the free walk from `enablingTools`; keep the free walk usable for observation only.
2. If the free walk is intentionally sufficient, publish that in `lat.md/precision-agronomy.md#Scouting` and in the tool description so an agent does not overpay for admissibility.
3. Include `source` and `uncertainty` in the rejection `data` so a text-only agent can see why its current read passed or failed.

No runtime probe was run; this stage is source-verified only.
