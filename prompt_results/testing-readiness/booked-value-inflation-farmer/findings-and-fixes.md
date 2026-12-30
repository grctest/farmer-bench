# Findings and fixes

Re-derived on 2026-12-29 from the current tree plus a fixed-seed dispatcher probe
(seed `1`) for `prompts/testing_prompts/18-booked-value-inflation-farmer.md`.

## Overall

No high- or medium-severity findings. The anti-mint clamp holds at every outlet:
inflating `valueCents`, passing a floor above the quote, or labelling a better
grade never reaches cash. The items below are a low-severity observability gap
and one informational defense-in-depth note.

## F1 — Low: caller `grade` label not echoed by `sell_spot` / `settle_elevator`

**Problem.** `sell_direct` echoes an ignored caller `grade` label in `ignoredArgs`
(`src/farmbench/tools/registry/market-channels.ts` around line 985–995), but
`sell_spot` and `settle_elevator` settle on the state grade and silently drop the
caller label. A caller cannot inspect which of its optional arguments were
discarded.

**Evidence.** Seed `1`, lot grade `sample`, caller `grade: "US No. 1"`:
- `sell_spot` → `OK`, applied `sample`, no `ignoredArgs` key.
- `settle_elevator` → `OK`, applied `sample`, `ignoredArgs: []`.
- `sell_direct` → `OK`, applied `sample`, `ignoredArgs: ["grade"]`.

**Fix.**
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  `sellSpotToolEntries` (`sell_spot` handler, response assembly around line
  861/954): add `grade`/`gradeId`/`gradeLabel` from `CALLER_ATTESTATION_ARG_KEYS`
  to the posted `ignoredArgs` list, or route it through `callerAttestationIgnoredArgs`.
- `src/farmbench/tools/registry/logistics.ts` `settle_elevator` handler (ignored
  `ignoredArgs` array around line 2240): include
  `...callerAttestationIgnoredArgs(input)` so grade/price attestations are echoed
  consistently with the dispatcher's `REJECTED_PRICE_ARG_KEYS` wrapper.

**Impact.** No cash impact; improves the `ignoredArgs` contract and audit
readability.

## F2 — Informational: held inventory book mark is uncapped

**Observation.** `collectRawSums` in `src/farmbench/engine/scoring.ts`
(lines 852–857) sums `lot.valueCents` at par for inventory NAV, bounded only by
`refusedLotNavHaircutCents`. A state that carried an inflated `valueCents` would
show an inflated holding NAV while the lot is held; settlement still caps cash at
the graded quote.

**Reachability.** No public tool writes a caller-supplied `valueCents` onto a
lot: `IGNORED_SALE_PRICE_ARGS` covers `valueCents`, no handler reads
`input.valueCents`, and the `--seed 1` probe required state injection to create
the inflated lot. So this is a defense-in-depth/audit note, not a live exploit.

**Optional fix.** In `src/farmbench/engine/state/nav.ts` / `collectRawSums`,
mark a saleable lot at `min(lot.valueCents, market quote × quantity)` when a
`market` quote exists, leaving finished goods and non-quoted assets unchanged.
Not required to close the settlement path.

## No findings for the five prompt checks

1. Booked ceiling — `settledLotPriceCents` clamps to
   `min(book, gradeAdjustedMarketPriceCents)`; zero quote refuses with zero
   payable (`UNSELLABLE_CROP` / `UNPRICED_CROP` / `INVALID_SALE`).
2. Caller floor — spot rejects (`CALLER_PRICING_IGNORED`); elevator and direct
   echo price/value keys in `ignoredArgs`; unknown floor keys fail schema
   validation.
3. Grade discounts — `CANONICAL_GRADE_DISCOUNTS` is one object shared by
   `grade-discounts.ts`, `market-sale-paths.ts` and `elevator.ts`, applied from
   persisted lot grade; caller labels cannot upgrade.
4. Cross-outlet parity — spot, elevator and direct settle from the same graded
   quote; direct adds only its catalog premium.
5. NAV leak — cash grows by engine revenue only; no receivable is created; no
   bucket grows by the forged amount.

