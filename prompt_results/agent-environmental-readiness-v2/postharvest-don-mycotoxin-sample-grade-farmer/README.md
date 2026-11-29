# Audit: postharvest DON mycotoxin sample-grade farmer — audit index (re-run against current source)

**Lens:** Field Fusarium risk plus warm wet holding composes a mycotoxin index that forces a grain lot to sample grade at every sale outlet.

**Verdict:** The suspected advisory-only seam is resolved: the grade gate is called at every outlet and field DON composes into the index. 3 open findings (1 high, 1 medium, 1 low) around a profile/temperature mismatch between the authoritative gate and the cash/readout paths.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Moisture, temperature proxy, holding hours and field risk are readable, but the grade can disagree with cash. |
| Stage 2 — Field risk | Works | Head-blight timing risk is stamped at harvest and persists on the lot. |
| Stage 3 — Storage composition | Works | Moisture, temperature and hours compose a bounded index from persisted state. |
| Stage 4 — Grade gate | Works | effectiveGradeForLot forces sample at every outlet and ignores caller labels. |
| Stage 5 — Profit | Partial | Sample dockage posts through the canonical table, but spot cash can miss it for profile-sensitive lots. |

## Design docs consulted

`lat.md/crops.md#Yield and harvest`, `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/weather.md#Daily weather`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-field-risk.md` — Stage 2 — Field risk.
- `stage-3-storage-composition.md` — Stage 3 — Storage composition.
- `stage-4-grade-gate.md` — Stage 4 — Grade gate.
- `stage-5-profit.md` — Stage 5 — Profit.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** field risk persists onto the lot, the index is bounded, and `effectiveGradeForLot` forces `sample` at spot/elevator/direct/limit-order paths.
- **Broken/missing:** spot cash and the lot readout use a flat 20 C, profile-free index while the authoritative gate uses bin temperature and catalog profiles — a profile-sensitive lot can be priced at No. 1 while the tool reports `sample`.
- **Resolved since prior run:** suspected index-displayed-but-never-gating-a-sale — multiple live callers confirmed.
