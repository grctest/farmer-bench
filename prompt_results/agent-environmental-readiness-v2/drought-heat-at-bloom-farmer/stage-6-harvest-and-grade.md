# Stage 6 — Harvest and grade (drought-heat-at-bloom farmer)

**Purpose.** Does drought-depressed nectar change extractable honey and cash, not just crop yield?

## What works

Drought reduces `nectarFlow` (stage 3), so `colony.honeyKg` entering `harvestApiaryHoney` (`registry-apiary-harvest.ts:62-403`) is lower. `harvestCapacity` (`:125-176`; `apiary-quality.ts:817-849`) gates what the line/store can clear, and `honeyGrade` plus `buyerChannelGate` price the lot (`:216-300,367-403`). The honey moisture default is weather-derived (`bees-winter-storage.ts:118-120`), so a dry/hot regime also shifts storage moisture. `source-verified`.

## What is broken / missing

**OPEN F34-07 (LOW)** — the food-safety observation's stale `view.moisturePct`/`view.floralPurityPct` read (`observe.ts:558-572`) can report a grade inconsistent with the settled honey lot under drought-driven moisture changes. Same fix as stage 1.

## How to fix

Read the persisted `honey*` fields in `observe.ts:558-572` (see stage 1). No harvest-settlement fix needed.
