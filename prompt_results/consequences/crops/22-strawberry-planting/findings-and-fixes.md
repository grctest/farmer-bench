# Findings and fixes

Re-derived 2026-12-28 from the current tree. All findings are **source-verified**; no runtime probe was run. Severity uses the shared consequence contract: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance or valuation failure), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## Resolved since prior audit

The prior report in this folder (historical, anchor-only) recorded **zero findings**; it checked 18 source anchors and 0 `lat.md` references. Every one of those 18 anchors still resolves in the current tree, so no prior finding existed to resolve or keep open.

The prior pass nevertheless treated the following as established because the symbol resolved, and this audit re-classifies them:

| Prior claim | Current status | Implementing symbol |
|---|---|---|
| `recordBlockDiseasePressure` is a live disease writer | **Still open (High)** — exported helper with zero production callers | `perennial-blocks.ts#recordBlockDiseasePressure` |
| `recordBlockSkippedYear` persists skipped years (claimed in `lat.md/crops.md`) | **Still open (Medium)** — zero production callers; only internal backfill on a later harvest | `perennial-blocks.ts#recordBlockSkippedYear`, `#backfillSkippedYears` |
| Refused fruit cannot be sold, so valuation is closed | **Resolved partly, still open (High)** — refusal works at the sale gate but the lot still carries a positive NAV book value | `sellPerennialFruitLot`, `scoring.ts#refusedLotNavHaircutCents` |

---

## F-01 (High) — Refused-grade fruit lot keeps positive NAV and has no direct public disposal tool

**Where:** `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (grade `sample` when `qualityFactor < 0.70`), `#FRUIT_REFUSED_GRADES = ['sample']`, `#sellPerennialFruitLot` (returns `QUALITY_REFUSED`); `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents` + `#computeNav` inventory sum (lines ~852–861); `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (does not include `sample`).

**Caller chain:** `harvest_perennial_block` → `harvestBlock` → lot with `grade: 'sample'`, `valueCents = round(unhaircut * 0.5)`. `sell_perennial_fruit` → `sellPerennialFruitLot` → `QUALITY_REFUSED`. NAV read → `computeNav` → `inventory` sums `lot.valueCents`; `refusedLotNavHaircutCents` sees no block because `lotGradeHoldQuarantineBlock` does not flag `sample` and no `refusalReason` was stamped.

**Persisted before/after:** before harvest no lot; after harvest `state.inventory` gains a lot with `grade: 'sample'` and positive `valueCents`. A refused lot is not saleable at any outlet yet contributes positive book value to holding NAV.

**Ledger/NAV effect:** harvest posts nothing; NAV carries the refused lot at `valueCents`. Disposal posts `losses` 2,500¢ / `cash` 2,500¢ and removes the lot, so the NAV drop is `valueCents + 2,500¢`. Because the estate is valued on the lot's fictional value until disposal, an agent can keep a worthless lot on the books (and even prefer that to paying disposal) at the end of a 365-day run when only holding NAV is scored for a completed outcome.

**Evidence class:** source-verified.

**Severity:** High (valuation failure and a perverse incentive to retain unsaleable output).

**Fix (exact):**
- In `harvestBlock`, when `grade` is in `FRUIT_REFUSED_GRADES`, stamp a persisted refusal marker on the lot (e.g. `refusalReason: 'fruit_sample_grade'`) and set its `valueCents` to `0`; stop using it as an ordinary inventory mark.
- In `scoring.ts#refusedLotNavHaircutCents`, also treat `isPerennialCropId(lot.productId) && FRUIT_REFUSED_GRADES.includes(lot.grade ?? '')` as `UNSOUND_LOT` (full write-down) or add `sample` to the refusal path in `lotGradeHoldQuarantineBlock`.
- Expose a direct `dispose_perennial_fruit` public tool (or add a `dispose` action to `sell_perennial_fruit`) that calls `disposePerennialFruitLot` and reports the 2,500¢ posted cost; today disposal is only reachable by attempting donation/processing/forced-sale with the lot.
- Keep the refusal and the disposal cost as one truth: removal must clear the lot once and post the loss once.

**Negative regression N-F01:** establish → thin to overload so quality factor < 0.70 → harvest → assert lot `grade === 'sample'`, `valueCents === 0`, NAV excludes the lot, `sell_perennial_fruit` returns `QUALITY_REFUSED`, `dispose_perennial_fruit` posts `losses` 2,500 and removes the lot; a second disposal returns `NO_SUCH_LOT` with no second posting.
**Positive regression P-F01:** harvest a quality ≥ 0.70 lot (US No. 2), assert `valueCents > 0`, NAV includes it, and `sell_perennial_fruit` settles once at book value with the provisional disclosure.

---

## F-02 (High) — `recordBlockDiseasePressure` has no production caller; no in-season disease or stand-loss consequence

**Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (definition only), `#PerennialBlockState.diseasePressurePct`, `#perennialBlockFactor` (reads it), `#blockStandHealth01`, `#perennialBlockAlerts` (`perennial:disease:<fieldId>`), `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`strawberry: 'orchard_replant'`), `#rotationPathogenPressure`, `#orchardReplantSuccessorPressure`.

**Trace:** `grep recordBlockDiseasePressure src/` returns only the declaration. The only writer of `diseasePressurePct` is `establishBlock`, and only when `orchardReplantSuccessorPressure` > 0, which itself requires a prior `fieldHistory` row with `diseasePressurePct > 0`. `removeBlock` only copies `block.diseasePressurePct` (0 by default) into `fieldHistory`. So in a fresh run no value can ever become non-zero. `diseasePressurePct` is a dead seam; the disease alert, the health factor and the rotation carry-over are unreachable.

**Persisted state:** no writer; `diseasePressurePct` stays undefined on all blocks.

**Ledger/NAV effect:** none currently; latent valuation/alerting path never fires.

**Evidence class:** source-verified.

**Severity:** High (major missing consequence: no in-season disease, no stand loss, no disease carry-over except an unreachable chain).

**Fix (exact):**
- Either (a) add a Night/agronomy caller that accumulates `diseasePressurePct` from a persisted host/inoculum source on `PerennialBlockState`, clamp 0–100, and call `recordBlockDiseasePressure`; and add an explicit stand-loss state (e.g. `standLossPct` on `PerennialBlockState`) consumed by `perennialBlockFactor`, or (b) if disease is out of scope for strawberry, remove the unused alert and disease fields rather than leaving an implied consequence. `lat.md/crops.md` claims disease pressure “persists” via `recordBlockDiseasePressure` — that sentence must be corrected to match whichever branch lands.
- Add an invariant bound for `diseasePressurePct` (0–100) in `invariants-extra.ts` alongside the existing block checks.

**Negative regression N-F02:** run 730 days on a diseased predecessor (force `fieldHistory[].diseasePressurePct = 60`) and remove/replant strawberry; assert the new block starts with `diseasePressurePct > 0`, `perennialBlockFactor` is multiplied below 1, and `perennial:disease:<fieldId>` names `remove_perennial_block`; assert no silent reset on rollover.
**Positive regression P-F02:** clean predecessor (`diseasePressurePct = 0`) replants with no disease stamp and a neutral health factor; removing at resale does not write disease debt.

---

## F-03 (Medium) — Skipped bearing year is not stamped at the year boundary

**Where:** `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` (zero callers), `#backfillSkippedYears` (only called from `#harvestBlock`), `#perennialBlockAlerts` harvest alert (`perennial:harvest:<fieldId>`, only after `profile.thinEndDay`), `#perennialBlockFactor` (filters `skipped` entries).

**Trace:** A strawberry established on day 1 year 0 that is never harvested in year 0 leaves `yieldHistory = []`, no lot, no haircut record. The harvest alert fires after day 150 (`enablingTool: 'harvest_perennial_block'`). At day 365 there is no Night pass that calls `recordBlockSkippedYear`; the `skipped` row is only added if a later `harvestBlock` runs (`backfillSkippedYears(block, bearingStartYear, clock.yearIndex)`).

**Persisted state:** no skip row at rollover; a 365-day run ends with `yieldHistory` empty and the block still in NAV. In a 730-day run the skip is backfilled only when the second-year harvest runs.

**Ledger/NAV effect:** no penalty (by design: “the marker is inspectable history, not a charge”); the block stays a NAV asset at structure resale. A skipped year does not itself reduce `perennialBlockFactor`.

**Evidence class:** source-verified.

**Severity:** Medium (consequence is late and depends on a future harvest; the prompt explicitly asks to verify the marker).

**Fix (exact):**
- Add a Night/year-end caller in the finance/agronomy Night sequence that, at day 365 (or on the year rollover), calls `recordBlockSkippedYear` for every bearing block lacking both a real and a skipped row for the closing `yearIndex`. Expose it on the observation so the marker is visible in `get_perennial_status` at rollover.
- Update `lat.md/crops.md` (“skipped years persist via `recordBlockSkippedYear`”) so the claim matches the caller.

**Negative regression N-F03:** establish strawberry day 1, do not harvest in year 0, end day 365 → assert `yieldHistory` contains `{year: 0, score: 0, skipped: true}`, no `FRUIT-…-0` lot, and the block remains with its structure; assert `perennialBlockFactor` in year 1 ignores the skipped row.
**Positive regression P-F03:** harvest in year 0 → real row `{year: 0, score: >0}` present and no skipped row for that year; a 730-day replay reproduces the same history.

---

## F-04 (Medium) — Skipped thinning carries no consequence; overload only via an explicit call

**Where:** `establishBlock` sets `cropLoadPct: profile.targetCropLoadPct` (75); `thinFruit` is the only mutator; `perennialBlockFactor` multiplies by `1 - min(0.25, (load - 75) * 0.005)`; `perennialBlockAlerts` emits `perennial:thin:<fieldId>` until `lastThinYearIndex === yearIndex`.

**Trace:** if the agent never calls `thin_perennial_fruit`, `cropLoadPct` stays 75, the penalty formula `load > 75` is false, and there is no yield or grade consequence. “Skip thinning” is therefore free; the only way to reach the overload penalty is to call `thin_perennial_fruit` with a load > 75. The thin alert still fires every year (expected, it is the “due” notification), but the failure mode the software is supposed to punish cannot arise from neglect.

**Persisted state:** `cropLoadPct` remains 75; `lastThinYearIndex` remains undefined; no penalty.

**Ledger/NAV effect:** save the 180,000¢ thin cost with no cost to yield/grade.

**Evidence class:** source-verified.

**Severity:** Medium (partial mechanic).

**Fix (exact):** either model a natural crop-set drift toward an above-target load in `perennialBlockFactor`/a Night pass when the thinning window closes unthinned (e.g. treat `lastThinYearIndex !== yearIndex && day > thinEndDay` as an implied load above target, bounded), or make `thinFruit` required to reach the target and start a new block above target (e.g. `cropLoadPct: 100` at establishment until thinned to 75). Update `lat.md/crops.md` to state which is true.

**Negative regression N-F04:** establish day 1, do not thin, harvest after day 150 → assert a documented overload penalty applies and the grade drops; the alert must name the enabling tool before the window closes.
**Positive regression P-F04:** thin to 75 in days 90–150 → no overload penalty, full grade, and the once-per-year guard rejects a second thin (`PRECONDITION_FAILED`).

---

## F-05 (Medium) — Pre-window thinning alert mis-reports “late” with medium severity

**Where:** `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` (non-wrap branch returns `365 - end + day` when `day < start`), `#perennialBlockAlerts` (thin block, `severity: late > 30 ? 'medium' : 'low'`).

**Trace:** for strawberry thin window 90–150, on day 1 `daysPastWindow(1, 90, 150) = 365 - 150 + 1 = 216`; the alert message reads “needs fruit thinning (days 90-150); 216 day(s) late” and gets `medium` severity. The window has not opened yet, and `thin_perennial_fruit` would answer `PRECONDITION_FAILED` for the next 89 days. The next-open fields (`nextOpenDay: 90`) are correct, so the prose and severity disagree with them.

**Persisted state:** none mutated; observation only.

**Evidence class:** source-verified.

**Severity:** Medium (material agent friction; false deadline).

**Fix (exact):** in `daysPastWindow`, return `0` when `day < start` for a non-wrap window; keep the “after the end” arithmetic only for `day > end`. Optionally change the alert message to “opens in N days” when the window is upcoming, and use `late > 30` only after the end.

**Negative regression N-F05:** set clock to day 1 for a strawberry block; assert the prune alert severity is `medium` (window open, not late), the thin alert has no “late” wording, and `severity` is `low` with `nextOpenDay: 90`.
**Positive regression P-F05:** set clock to day 181; assert the thin alert now reports `31 day(s) late` and `medium`.

---

## F-06 (Low) — `sell_perennial_fruit` has no explicit input schema

**Where:** `src/farmbench/tools/registry/perennial-blocks.ts` — the `sell_perennial_fruit` entry (order 150.55) omits `inputSchema`, and `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` has no entry for it either (unlike the other perennial tools).

**Trace:** `validateToolArgs` treats a tool with no declared schema permissively during the staged rollout, so the argument key (`lotId`/`lot_id`) is not validated and provider schema generation falls back to `fallbackArgKeysFor`.

**Evidence class:** source-verified.

**Severity:** Low (schema parity drift).

**Fix (exact):** add the same closed `inputSchema` shape used by `remove_perennial_block` with one required alternative for `lotId`/`lot_id` and `additionalProperties: false`. Update `TOOL_SCHEMA_VERSION` only if the schema shape rule requires it.

**Negative regression N-F06:** dispatch `sell_perennial_fruit` with an unknown key → `VALIDATION_ERROR` and no lot consumed.
**Positive regression P-F06:** dispatch with a valid `lotId` → `OK`, one ledger posting, lot consumed.

---

## F-07 (Low) — Fruit lots have no cold-chain/holding seam (documented gap)

**Where:** `src/farmbench/engine/perennial-blocks.ts#FRUIT_INSTANT_SALE_BASIS`, `#sellPerennialFruitLot` (no `flowerQuality`/cooler read; refuses a relabelled cooled lot as `INSTANT_SALE_ONLY`), `#disposePerennialFruitLot` (fixed 2,500¢ cost).

**Trace:** the current design is an instant sale at book value. There is no `flowerQuality` or cooler seam for the fruit lot and no holding-time discount, so “hold fruit warm/long” has no persisted consequence. The code is self-consistent and discloses this; the prompt requires reporting the gap rather than inventing a mechanic.

**Evidence class:** source-verified.

**Severity:** Low (documented design gap; not an exploitable loophole).

**Fix (exact):** if the desired design is a cold chain, add a persisted `fruitQuality`/`holdingHours` seam on `InventoryLotState` written by a Night pass and read by `sellPerennialFruitLot` (quality factor → grade); otherwise keep the disclosure and record the gap in `lat.md/crops.md`.

**Negative regression N-F07:** stamp a relabelled `fruitSaleBasis: { saleBasis: 'cooled' }` on a fruit lot → `sell_perennial_fruit` returns `INSTANT_SALE_ONLY`, no cash, lot intact.
**Positive regression P-F07:** unmodified lot → settles at book value, `FRUIT_INSTANT_SALE_BASIS` echoed.

---

## F-08 (Low) — `lat.md` describes disease/skip consequences as live without callers

**Where:** `lat.md/crops.md` lines 150–152 (orchard/perennial paragraph) names `recordBlockDiseasePressure` and `recordBlockSkippedYear` as implemented consequences.

**Trace:** both symbols resolve but have no production caller (above). The documentation thus overstates compiled support; an auditor reading the map would believe the consequences are live.

**Evidence class:** source-verified.

**Severity:** Low (documentation/helper drift).

**Fix (exact):** reword the two sentences to “published helper (no production caller yet; see F-02/F-03)” or wire the callers.

**Negative regression N-F08:** grep check in the doc-lint suite (if any) for “zero-caller helper described as live” resolves.
**Positive regression P-F08:** after fixing F-02/F-03, sentence matches the live caller.
