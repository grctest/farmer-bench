# Findings and fixes — unsellable output disposal and liability

Ranked Critical / High / Medium / Low. No Critical, High or Medium finding was established from
source in the original pass. (Enhancement pass: two Medium findings added - see NEW-01 and
NEW-02.)

## Resolved since prior audit

No prior `prompt_results/consequences/cross-system/08-unsellable-output-disposal-and-liability/`
report exists in this workspace, so there is nothing to mark resolved or still-open.
Per-entity audits under `prompt_results/consequences/{animals,crops}/` are historical only.

## F-01 — Refused-lot disposal cost is a flat fee independent of lot size

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/food-safety.ts#LOT_DISPOSAL_COST_CENTS` (2500 cents,
  line 590), posted in `#disposeRefusedLot` (lines 691-696) and reused by
  `src/farmbench/engine/postharvest.ts:779-793` and
  `src/farmbench/engine/value-added-processing.ts:1026-1040`.
- **Why it matters:** a 1-bu condemned lot and a 100,000-bu condemned lot both post exactly
  $25 of disposal cost. The liability of a large condemned lot is therefore understated (and
  a tiny one over-charged), so the economic consequence of condemnation does not scale with
  the quantity at risk. The write-off of the lot's book value is separate and does scale; only
  the disposal cost is flat.
- **Exact fix:** make the posted disposal cost a bounded function of the lot's quantity and
  hazard class (for example a per-unit handling rate with a floor and a cap), keeping whole
  cents and the existing once-key `refused-lot-disposal:${lot.id}`. If a flat fee is intended,
  document it as provisional and expose it in the disposal result so the understatement is
  disclosed rather than silent.
- **Positive regression:** two condemned lots of the same product at 10 bu and 10,000 bu → the
  posted disposal cost is monotonically non-decreasing in quantity and the large lot's cost is
  materially greater than the small lot's; the once-key still prevents a second post.
- **Negative regression:** dispose the same lot twice → exactly one ledger entry and one
  removal; a sound lot is still refused with `LOT_NOT_REFUSED`.

Re-verified: `food-safety.ts:590,691-696`, `postharvest.ts:779-793`,
`value-added-processing.ts:1026-1040` (source-verified). The once-key is
`refused-lot-disposal:${lot.id}` (`food-safety.ts:682`).

## New findings (enhancement pass)

### NEW-01 — Spill liability is stamped per crop year with no posted-total memory

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (`:496-533`),
  `#wasteLiabilityStamp` (`:262-267`), `#wasteNightLiabilityAccrualCents` (`:278-310`,
  `alreadyPostedCents: 0` passed at `:505`).
- **Why it matters:** the stamp is `waste_liability_posted:${spillId}:${yearIndex}`, so each
  uncontained reportable spill posts at most once per crop year, while the accrual is
  computed as `min(cap, fullLiability - 0)`. Within a year, a spill whose liability exceeds
  `WASTE_NIGHT_LIABILITY_CAP_CENTS` (50,000c) never posts the remainder, even though the code
  comment and the notice describe a per-tick cap that accrues across ticks (500c/L means a
  100 L spill already reaches the cap). Across the year boundary the stamp changes and
  `alreadyPostedCents` is still 0, so the same untouched spill is charged the same capped
  amount again. The ledger therefore both understates (remainder never posted this year) and
  overstates (repeat charge next year), and containing the spill stops accrual with the
  remainder unposted.
- **Exact fix:** persist the cumulative posted amount per spill (or derive it from
  spill-keyed ledger once-keys, not year-keyed ones), pass it as `alreadyPostedCents`, and key
  the stamp on the posted total or the tick rather than the crop year. Keep the per-tick cap.
- **Positive regression:** a 1,000 L uncontained spill with no rider → the full 500,000c
  liability is posted across ticks, each tick at most 50,000c, and year 2 posts nothing more
  for the same spill.
- **Negative regression:** a 20 L spill (10,000c) posts exactly once and never repeats; a
  contained spill stops accruing.

### NEW-02 — Evasion fine is capped at cash and the remainder is forgiven by the marker

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`
  (`:327-383`; `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000` at `:88`; cash cap at
  `:344-347`; marker write at `:368-378`).
- **Why it matters:** the fine is `min(25_000, max(0, cashCents))`. When cash is between 1c
  and 24,999c the handler posts only the available cash and then sets the permanent
  `livestockEvasionFines[movementId]` marker, so the unpaid remainder can never be charged.
  Only an exactly-zero cash balance avoids the marker (early return at `:348-350`). An agent
  can therefore pay pennies for an unreported-movement evasion by keeping cash low at the
  gate, and the ledger understates the fine.
- **Exact fix:** charge the full fine, posting any shortfall to `accounts_payable` (for
  example through `postUncoveredObligation`), and set the marker only when the fine is fully
  settled. Alternatively keep the marker but persist the remaining balance and re-charge it
  on the next gate evaluation.
- **Positive regression:** cash 1,000c at the gate → 25,000c total liability (1,000c cash +
  24,000c payable), and the payable survives until paid.
- **Negative regression:** cash 30,000c → exactly 25,000c charged once; a replay of the same
  movement does not charge a second time.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F-01 | Confirmed (Low) |
| NEW-01 | New (Medium) |
| NEW-02 | New (Medium) |

Counts: 1 confirmed, 0 corrected, 0 invalidated, 2 new.
