# Stage 4 — Enforcement

Question: does lay-up actually protect machines through winter, or is it a notice-only no-op?

## Design intent

`lat.md/season-workflows.md` expects stored machines to survive the frozen months.

## What works (source-verified)

- `layUpProtectionActive`/`layUpCoverActive` (`machinery-system.ts:1488-1518`) spare laid-up machines from cold-soak loss and machine storm damage (`infrastructure-assets.ts:894`), and the through-year stamp carries protection into spring.

## What is broken / missing for an AI agent

- Enforcement depends on the private Night helper's stamp; the public tool writes the same seams independently (F-02), so a future drift between the two could silently break protection while both still report success.

## How to fix

Make both paths call one exported lay-up function and add an invariant that `laidUp === true` implies active protection during freezing nights.
