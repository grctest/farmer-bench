# Audit: root-crop-frost-cellar-loss farmer — audit index (re-run against current source)

**Lens:** Sub-zero nights after harvest shrink and regrade unprotected potato and sugar-beet root lots in storage, while a protected clamp avoids the loss.

**Verdict:** The suspected notice-only seam is resolved: Night ticks shrink quantity/value and regrade persisted lots. 2 open findings (1 medium, 1 low): the frost notice names a tool that cannot set clamp protection, and no paired lens.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Works | Lot temperature, clamp condition, holding conditions and frost threshold are readable. |
| Stage 2 — Exposure | Works | Loss derives only from night minimum temperature and persisted protection. |
| Stage 3 — Night writer | Works | Night tick applies the loss once and regrades the lot, not a notice alone. |
| Stage 4 — Protection | Partial | A protected clamp measurably avoids loss, but the frost alert's enabling tool cannot set it. |
| Stage 5 — Profit | Partial | Regraded lots settle through outlets; a fixed-seed protected-vs-exposed comparison is unproven. |

## Design docs consulted

`lat.md/crops.md#Crop quality and rotation memory` and `#Yield and harvest`, `lat.md/weather.md#Daily weather`, `lat.md/environmental-systems.md`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-exposure.md` — Stage 2 — Exposure.
- `stage-3-night-writer.md` — Stage 3 — Night writer.
- `stage-4-protection.md` — Stage 4 — Protection.
- `stage-5-profit.md` — Stage 5 — Profit.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** sub-zero loss is bounded, applied once per Night, persisted to lot quantity/value/grade, and protection via `clampCondition` measurably avoids it.
- **Broken/missing:** `ROOT_FROST_EXPOSURE` names `configure_root_store`, which cannot write `clampCondition`; no paired protected-vs-exposed season lens.
- **Resolved since prior run:** suspected published loss helper with no Night caller — `applyRootFrostExposure` has a live Night caller and real state writes.
