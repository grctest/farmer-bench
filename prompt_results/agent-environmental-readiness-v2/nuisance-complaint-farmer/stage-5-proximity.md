# Stage 5 — Proximity

Question: are complaints spatially and causally plausible?

## Design intent

`lat.md/community-welfare.md` and `lat.md/environmental-systems.md` tie nuisance sources to nearby sensitive neighbours.

## What works (source-verified)

- `nearestSensitiveNeighbour` (`community.ts:612`) resolves the closest sensitive neighbour for `drift` and `runoff`; `wildlife.ts#wildlifeAlerts:749` supplies causally plausible wildlife complaint signals. These kinds are spatially grounded.

## What is broken / missing for an AI agent

- **Low finding:** odour/noise/trespass events target `(neighbours ?? [])[0]` (~`:1110`) instead of the nearest sensitive neighbour, so the complaint can be filed by an arbitrary first neighbour regardless of proximity.

## How to fix

Use `nearestSensitiveNeighbour` for all six kinds, with the first neighbour as a fallback only when no neighbour is sensitive.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: nearestSensitiveNeighbour (:725) and wildlifeAlerts (:749) are live; first-neighbour targeting (Low) remains open.
