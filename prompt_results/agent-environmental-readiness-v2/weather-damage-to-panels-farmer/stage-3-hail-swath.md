# Stage 3 — Hail swath

Question: does localized hail damage a field's panels and structures?

## Design intent

`lat.md/weather.md` documents a localized hail swath with per-field intensity; `lat.md/events-markets.md` describes event registration.

## What works (source-verified)

- `weather.ts#hailSwathIntensity` (`:1273`) and `#hailDamageForField` (`:1318`) provide reason-specific, field-local intensity; the agronomy path consumes them for crop damage.

## What is broken / missing for an AI agent

- **F-02 (Medium-High):** `events.ts:609-623` passes only `eventId` and `severity` to `applyStructureWeatherDamage`; no `fieldId`/`structureIds` are supplied, so the default targets all structures with event-wide severity. Panels at a field outside the swath are damaged identically to those inside it.

## How to fix

Derive site-level swath intensity from the energy site's `fieldId`, filter `structureIds` to that field, and pass both to `applyStructureWeatherDamage` with the canonical condition write.
