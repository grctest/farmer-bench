# Stage 7 — Profit (rotation planner, v4)

The reference floor improved, but sequence still cannot change a single-season score.

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 opening 21,134,000c → terminal 20,655,165c, profit **−478,835c**; seeds 2/3 +945,707c/+1,469,650c; floor enforced by `scripts/check-reference-year.ts` (F-01 PARTIAL — the v3 −5,634,594c/all-negative claim is obsolete). History is appended at harvest (`src/farmbench/engine/crop-completion.ts:1225,1248`) at the same `yearIndex`, so the crop's own quality never sees its rotation history in the scored year (F-04). The v3 four-year corn (0.781) vs diverse (1.019) helper comparison was **not re-probed**.

**Fix.** Feed already-harvested current-year history into the next planting's initial management quality, or score over multiple years, and add a two-year A/B probe. Higher fixed-cost/yield calibration stays external.
