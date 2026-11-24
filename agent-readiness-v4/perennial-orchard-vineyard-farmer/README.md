# Perennial orchard / vineyard farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an agent can establish and run a perennial block (apple, grape, peach, cherry) through a 365-day season on the public tool surface — a deliberate long-horizon boundary test. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: `get_perennial_status`/`get_field_status`/`get_crop_guide`/`get_perennial_profiles`, establishment and NAV effect, in-window care, yield path, harvest→lot→sale, removal/salvage, and fixed-seed 365-day profit/payback disclosure.
- Out of scope: annual row-crop, livestock, bee and marketing depth except where a block touches NAV, catalog, work orders or sale seams. Over-horizon payback is reported as a finding, not fixed by changing the scoring horizon (`prompts/17-perennial-orchard-vineyard-farmer.md` §5).

## Method

1. Read `prompts/17-perennial-orchard-vineyard-farmer.md`, the v3 folder fully, v1/v2 for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. Re-opened every cited `src/...` file and confirmed the current symbol/line; every citation below is checked against the current file.
3. **Runtime limit:** no new fixed-seed probe was run in this pass. Findings marked "source-verified, runtime not re-probed" rely on current source plus regenerated artifacts; no probe result is fabricated.

## Fresh bottom line

**The engine seam is fully wired and internally consistent, and two more v3 findings are now closed.** `sell_perennial_fruit` settles a graded fruit lot to cash (N-01 FIXED); removal credits full book-value salvage and is NAV-neutral (N-02 FIXED); yield/training/crop-load/lot args are in the common fallback keys (N-03 FIXED); `plant_field` refuses block fields with `BLOCK_FIELD_OCCUPIED` + a hint (S-05 FIXED); care windows and lateness severity reach alerts and the harvested factor (S-06 FIXED); care on a blockless field returns `NO_PERENNIAL_BLOCK` (S-07 FIXED). Post-v3: **V3-02 is FIXED** — `consumeInventoryQuantity` now drops a depleted lot rather than leaving a zero-quantity record (`src/farmbench/engine/storage-logistics.ts:348-374`).

**Two structural/economic limits remain (re-confirmed):** S-01 (Critical) — profiles bear at 3–5 years (`src/farmbench/engine/perennial-blocks.ts:26,42,58,74`) while `clock.yearIndex` stays 0 within a scored season, so `harvestBlock` returns `NOT_BEARING` (`:402`); this is disclosed up front via `get_perennial_profiles.noMonetizationPath` (`registry/perennial-blocks.ts:268`) and `get_perennial_status.paybackBeyondHorizon` (`:339`). S-02 (High) — all four profiles cost 60–88m¢ against ~10m¢ opening cash (design/external-data item); the *benchmark* is now only 2/3 profitable (seed 1 unprofitable at −478,835¢; seeds 2–3 +945,707/+1,469,650¢) with published profitability flags verified bidirectionally against recomputed profit, not an all-seeds floor, so S-02 remains open on both affordability and the orchard's within-horizon economics.

**Residuals:** V3-01 — training-system yield/cost factors are published but not applied by establishment/harvest, and status salvage overstates actual salvage by the cost factor; V3-03 — the payback warning is still absent from `buildObservation`.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| S-01 | Critical | still-open (design) | Years-to-bearing (3–5) exceed the horizon; in-season harvest `NOT_BEARING`, now disclosed pre-commitment. |
| S-02 | High | still-open (external data) | Profiles unaffordable at opening; benchmark only 2/3 profitable (seed 1 unprofitable), no orchard band. |
| S-03 | High | FIXED (residual V3-03) | Pre-commitment profiles/guide bulletin/cost-aware payback flag implemented. |
| S-04 | Medium | FIXED (partial → V3-01) | `perennialBlockFactor` can exceed 1 / is bounded; training factors remain cosmetic. |
| S-05 | Medium | FIXED | `plant_field` refuses a block field with `BLOCK_FIELD_OCCUPIED`. |
| S-06 | Medium | FIXED | Care windows, lateness severity and `nextOpenDay` reach alerts and lot factor. |
| S-07 | Low | FIXED | Care tools return `NO_PERENNIAL_BLOCK` on a blockless field. |
| N-01 | Critical | FIXED | `sell_perennial_fruit` settles a graded lot to cash at book value. |
| N-02 | Medium | FIXED | Removal is NAV-neutral with full book-value salvage. |
| N-03 | Low | FIXED | Yield/training/crop-load/lot args in common fallback keys. |
| V3-01 | Medium | still-open | Training factors published but not applied; status salvage overstates actual salvage. |
| V3-02 | Low | FIXED | Depleted fruit lots are removed from inventory (post-v3 fix). |
| V3-03 | Low | still-open | Payback warning not pushed into `buildObservation`. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Status/profiles/guide, bearing year, payback, care windows |
| [stage-2-establishment.md](stage-2-establishment.md) | Establishment, profile/training system, capital/NAV, annual separation |
| [stage-3-annual-care.md](stage-3-annual-care.md) | Prune/thin windows, once-per-year, missed-window behavior |
| [stage-4-yield-path.md](stage-4-yield-path.md) | `recordBlockYield`, block factor, crop load, biennial bearing |
| [stage-5-monetization.md](stage-5-monetization.md) | Harvest→lot→`sell_perennial_fruit`→cash; in-season reachability |
| [stage-6-exit.md](stage-6-exit.md) | `remove_perennial_block`, salvage, capital recoverability |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed result, payback-flag correctness, dead-end analysis |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — makes a profitable one-season orchard impossible or terminates the run.
- **High** — major capability/economic gap or irreversible poorly-disclosed decision.
- **Medium** — bounded gap in mechanic/discoverability, workable with effort.
- **Low** — hygiene, schema, error-code or advisory polish.
- Status: **FIXED** verified closed; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
