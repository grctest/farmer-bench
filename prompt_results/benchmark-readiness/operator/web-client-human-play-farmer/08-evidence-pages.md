# Stage 8 — Evidence pages

## Documented contract

`lat.md/web-client.md` says a Run Evidence Card reports validity evidence for one saved run (gate rows, completeness, V9 security, baselines, catalog provenance, JSON download) and only what the run record proves; the Release Panel shows the V1–V13 ladder with missing gates listed; the lens library shows the committed lens artifact.

## What works

- `src/_astro/src/components/play/evidence-card.tsx#EvidenceCard` renders the run report’s validity summary: baseline rows with `seedDigestScheme`, per-row `seedDigest` via `HashValue` (digests, not raw seeds), gate rows, security summary, completeness, catalog provenance.
- `src/_astro/src/components/play/release-panel.tsx#ReleasePanel` renders the V1–V13 ladder, marking absent evidence as not evaluated rather than hiding it.
- `src/_astro/src/components/game/lens-library.tsx#LensLibrary` fetches `/api/reference/lenses` through `useResource` and renders lens cards/seeds/verdicts.
- EvidenceCard/ReleasePanel are mounted from `src/_astro/src/islands/RunDetail.tsx`; LensLibrary is mounted inside the integrity desk (`integrity-desk.tsx`), so the pages are reachable.

## Broken or missing

- **Low — lens evidence displays raw fixture seeds.** `lens-library.tsx` renders `Seed {entry.seed}` and `Seed {seed.seed}` directly. Those strings come from the committed `docs/reference/scripted-year-baseline.json` fixture and are not per-run effective seeds, but the web lens displays them raw while the baseline evidence digests seeds. The audit prompt’s “never displays raw seeds” is therefore not strictly met.
- The EvidenceCard’s baseline rows are always `not-recomputed` (server never verifies a baseline artifact), so there is nothing stale but also no verified digest check.

## Fix

- Either digest the lens fixture seeds in `lens-evidence.ts` (and show digests) or label them explicitly as public fixture seeds in the UI. If a committed baseline artifact is added later, surface its recomputed hash state instead of a constant `not-recomputed`.
