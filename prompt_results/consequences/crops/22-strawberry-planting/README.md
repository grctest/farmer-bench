# Consequence audit — strawberry planting block

Source-only audit of one `strawberry` perennial block: neglected, delayed, overloaded,
frost/winter-exposed, unharvested, bypassed or removed care, traced from the current
engine through observation, paid recovery, provisional valuation and settlement.

## Overall verdict: Partially functional

The core strawberry loop is fully traced in source: establishment posts cash once and
carries a `PERENNIAL-<fieldId>` NAV structure at condition 100; dormant prune (days
340-60 wrap) and one in-window thin (days 90-150 toward load 75) persist stamps through
`applyBlockWork`; `harvestBlock` permits first-year bearing at age 1 and mints exactly
one `FRUIT-<fieldId>-<year>` lot carrying `provisional: true`,
`provisionalConstantId`, `provisionalHaircutPct` and
`provisionalUnhaircutValueCents`; `sellPerennialFruitLot` settles only the haircut book
value with `lienSaleGuard` truth; `removeBlock` salvages only the worn structure resale
value. The penalty arithmetic (`x0.85` unpruned, overload haircut, `0.05` biennial,
`0.6-1.2` clamp) is bounded and integer-settled.

## Technical-support result: Partially functional

Fully working: triggerability of every care/harvest/sale/removal omission through public
perennial tools with once-per-year guards and owner-hour caps; immediate persisted state
mutations; bounded progressive penalties; propagation to the NAV structure, shared
owner-hour pool and provisional lots; persistence of stamps, `yieldHistory` (capped at
`MAX_BLOCK_YIELD_HISTORY = 4`), age, condition/resale and provisional tags;
pre-commitment disclosure via `get_perennial_profiles`; actionable prune/thin alerts with
windows and enabling tools; paid bounded recovery; book-value settlement without
double-posting on retry or replay.

## Economic result: Not fully verifiable (gaps cap the claim)

The haircut economics are enforced (no caller can reclaim the unhaircut value), but four
loss channels have no state and therefore no price: frost/winter injury
(`FROST_CROP_HARDINESS_C` has no `strawberry` entry and the block has no injury field);
disease carry-over / stand decline (no disease or stand-loss state exists in
`perennial-blocks.ts`, `ROTATION_PATHOGEN_HOST_GROUPS` has no `strawberry`); cold-chain
spoilage of held fruit (lots carry no cooler/time seam and sale settles at book value);
buyer refusal or a disposal path (only lien and `INVALID_SALE` guards exist). A skipped
bearing year leaves no lot and no penalty — the block persists as a NAV asset — so
neglect-by-omission is under-priced. Recorded as findings F-C1..F-C4 (High/Medium).

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario: one field with an
  established `strawberry` block (`open_center`, age 1, load 75); observability `full`;
  livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance
  `pragmatist`; horizon 365 days (730 days for stand-loss / second-season claims).
- No runtime probe was performed: no tests, lint, typecheck, `lat check`, full checks,
  providers, or dispatcher calls were executed. All claims are source-derived.

## Evidence classes

- **source-verified**: every material claim cites a `src/...#symbol` whose definition
  and caller were read in current source.
- **committed-artifact**: catalog rows, persisted state shapes and register constants.
- **historical**: prior audit text, used only as leads, never as proof.
- Runtime-probed: none (explicitly not re-probed).

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Coverage caveats

- Parcels, labour, bins and buyers are coupling paths only, not audited scope.
- `strawberry` is a `PERENNIAL_PROFILES` block id, absent from `CROP_IDS`; no annual
  crop id, planting operation or catalog fruit quote was invented.
- `FAST_BEARING_PERENNIAL_PROVISIONAL` is a disclosed plan estimate with a register
  haircut, not a calibrated quote and not a yield accelerator for other profiles.
- Disease, frost injury, stand loss, cold-chain, disposal and buyer-refusal mechanics
  were not invented; each absence is a recorded gap with an exact file/symbol fix.
- Further detail: [causal-chain-matrix](causal-chain-matrix.md),
  [findings-and-fixes](findings-and-fixes.md), [verification](verification.md).
