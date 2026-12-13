# Verification - waterhemp

## Method

- Source-only audit. Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. No `plans/` or `deferred/` status.
- No full test suite, check chain, dispatcher probe or live model provider. Runtime **not re-probed**.
- All claims source-verified; none runtime-probed.

## Independent re-derivation of prior ids

| Prior id | Re-derived | Current status |
|---|---|---|
| W-01 | Yes: `agronomy.ts:1073-1078`, `crop-completion-harvest.ts:1242-1250` | Open (Medium) |
| W-02 | Yes: `agronomy.ts:797-811` | Open (Medium) |
| W-03 | Yes: `pests.ts:655-677`, `field-work.ts:915-940` | Open (Medium) |
| W-04 | Yes: `pests.ts:295-302`, `application-constraints.ts:1600-1610`; prompt note contradicted | Open (Low) |
| W-05 | Yes: `pests.ts:876-879` | Open as premise note (Low) |

## New in this pass

- W-06 (species seed-return chain dead), W-07 (pressure independent of seedbank).

## Prompt premises re-checked

- "First-match crop path is deterministic (e.g. potato blight precedes PVY/blackleg)": deterministic, but the example is a potato artifact (`pests.ts:535-559`). For corn the tie-break is insertion order among corn_rootworm, gray_leaf_spot and waterhemp.
- "`pestLossBand` has no production caller": stale; `pestSettlementEconomics` consumes it (`pests.ts:730`).
- "The weed-ladder charge is now priced by `weedSpeciesTreatmentChargeCents`": contradicted; the helper is dead (W-04).

## Environment limitations

None. No EIO was observed.

## Not checked

- No fixed-seed run: profitability, terminal state and multi-season repeatability unverified.
- Dispatcher schema parity asserted from registry source only.
