# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Counts: Critical 0, High 0, Medium 2, Low 1.

---

## F14-04 (Medium) - `sell_fish` cannot target a lot; sale is FIFO

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/crop-animal-expansion.ts:668-697`, `src/farmbench/engine/animal-enterprises.ts#sellFish` (1574).
- Why: the handler takes only `quantityLb`; the caller `lotId` is documented as ignored. Lots are consumed in array order (`1606-1647`), so an agent cannot choose to sell a lower-grade or older lot first, and grade/value of the sale depend on array order rather than intent. The original claim that value is not bound to the persisted lot is no longer true (`perLb = lot.valueCents/lot.quantity`, `1615-1618`).
- Exact fix: accept an optional `lotId` in `sellFish` and restrict consumption to that lot (validating it is a fish lb lot), falling back to FIFO only when omitted; keep the lien guard over all lots.
- Positive regression: given two fish lots of different grade, `sell_fish lotId=<B>` consumes B and credits B's value.
- Negative regression: an unknown or non-fish `lotId` is rejected without consuming inventory; omitting `lotId` still sells FIFO.

---

## F14-07 (Medium) - one dead fish lot blocks every fish sale

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts:1586-1599`.
- Why: before checking the requested quantity, the handler refuses if **any** fish lot has `quantity <= 0` or grade `dead`. A single dead lot therefore makes all healthy fish unsaleable, and the suggested enabling tool (`harvest_fish_pond`) does not clear the dead lot. This is a material agent dead-end.
- Exact fix: filter dead/zero lots out of the saleable set (or skip them) and only refuse when the requested quantity cannot be met from saleable lots; expose the dead quantity separately.
- Positive regression: with one dead lot and one healthy lot, a sale of healthy pounds succeeds and leaves the dead lot untouched.
- Negative regression: requesting more pounds than the healthy lots hold still returns `INSUFFICIENT_INVENTORY`.

---

## F14-08 (Low) - wrong enabling tool on fingerling cap rejection

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts:1246-1251`.
- Why: `FINGERLING_CAP_EXCEEDED` returns `enablingTool: 'build_fish_pond'`, but building another pond is not the remedy for over-stocking an existing pond; the agent should lower the fingerling count.
- Exact fix: return an enabling hint of `stock_fish_pond` with the per-acre cap in `details`, or omit `enablingTool`.
- Positive regression: the rejection includes `maxFingerlings` and does not send the agent to build.
- Negative regression: a valid fingerling count still stocks successfully.
