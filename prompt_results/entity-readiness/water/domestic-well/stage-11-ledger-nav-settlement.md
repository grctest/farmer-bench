# Stage 11 — Ledger, NAV and settlement

## Scope

Verify `advanceWaterOpsNight`, `applyIrrigateCompletion`, `irrigate_field`, `winterise_irrigation`, `manage_water_ops` and the power/fuel posting charge integer litres and cents once; that a denied irrigation posts no cash; and that the right/source contributes correctly to NAV or obligations.

## Trace matrix

| Path | Posting | Once/integer guard | Class |
|---|---|---|---|
| `buy_water_right` | `postLedgerEntry`: debit `land`, credit `cash`, `costCents` (integer, `Math.round`) | single call after funds/drought/capacity gates; state unchanged on refusal | source-verified |
| `irrigate_field` (order) / `schedule_irrigation` | no posting at order time; rejection returns the original state | `assertIrrigationOrderGates` short-circuits before creating/persisting a work order | source-verified |
| `applyIrrigateCompletion` | `postLedgerEntry`: debit `utilities`, credit `cash`, `costCents = round(energyKwh × tariff)`; `finance.cashCents -= costCents` | returns before the ledger when `appliedMm ≤ 1e-9`; `irrigationEnergyCostCents` asserts `Number.isSafeInteger` | source-verified |
| `winterise_irrigation` | `postLedgerEntry`: debit `utilities`, credit `cash`, 6,000¢; `cashCents = accountBalanceCents` | `ALREADY_CONTAINED` on winterised or pending order; refusal on insufficient funds | source-verified |
| `repair_burst_pipe` | `postLedgerEntry`: debit `repairs`, credit `cash`, 65,000¢ | skipped when `burstCostPosted` (Night already paid); `burstIrrigationRepairOnceKey` in `settleAgronomyCharges` makes the Night posting idempotent | source-verified |
| `test_well` | debit `professional_fees`, credit `cash`, `WELL_TEST_COST_CENTS` (25,000) | single posting; +5 condition capped at 100 | source-verified |
| `inspect_pivot service` / `manage_water_ops action:pivot` | `servicePivot` → `PIVOT_SERVICE_COST_CENTS = 6_000` | via `pay` + ledger | source-verified |
| `manage_water_ops action:frost` | 18,000¢ via `armFrostProtection` (`applyPlaybookAssetEffect`/`pay`), bounded `MAX_FROST_ARMS_PER_NIGHT = 4` | one posting per arm; eligibility gate before charge | source-verified |
| `proposed` no-op guard | `createIrrigateWorkOrder` uses `maybeActivateCropWorkOrder(..., {requireRunnable:true})`, so an irrigation order can never be booked as a charged `proposed` no-op | source-verified |
| Ledger integrity | `src/farmbench/engine/ledger.ts#postLedgerEntry` validates every entry, requires `debits === credits`, refuses postings after a closed watermark; `accountBalanceCents` derives cash from postings | source-verified |
| NAV — water rights | `src/farmbench/engine/scoring.ts#waterRightCapitalCents` = `Σ round(right.acres × 1_000)` for non-expired rights, exposed as the `waterRights` bucket (`basis`, `optIn:false`) inside `navAssetTotalCents`; an expired right (`expiresYearIndex < yearIndex`) contributes 0 | source-verified |
| NAV — obligations | no water-specific obligation is created; the burst repair is an immediate expense, not a liability | source-verified |
| Year-boundary durability | right expiry is computed against `state.clock.yearIndex` in NAV and in `ensureFieldWater`; `assertWater` re-validates on every tick; ledger postings carry tick watermarks | source-verified |

Representative amounts (source-derived): purchase 117,500¢ (40 ac, 1 yr) → `waterRights` NAV contribution 40,000¢; irrigation 1 mm over 40 ac = 5¢; winterise 6,000¢; burst repair 65,000¢; frost night 18,000¢; well test 25,000¢.

## Gate verdicts

- **Exposed** — pass.
- **Reachable** — pass.
- **Executed** — pass. Every tool posts through the single `postLedgerEntry` choke point and mutates `finance.cashCents` consistently.
- **Effective** — pass. Credits/debits are balanced and cash is drawn down; a denied irrigation posts nothing.
- **Settled and durable** — **pass with caveats**: NAV counts held rights (`acres × 1,000`), expired rights are excluded, and the right persists across ticks. Caveats: (a) the free implicit right from DW-01 is capitalised into NAV for free (see Stage 12); (b) `waterRightCapitalCents` ignores the purchase price, so a 1-year `domestic_well` buys 117,500¢ of expense into 40,000¢ of NAV.
- **Repeatable** — see Stage 12 (DW-03 breaks the annual reset).

## Findings

- **DW-01 (High)** — a right that was never purchased (implicit well) enters the `waterRights` NAV bucket at 40,000¢.
- **DW-03 (High)** — inherited annual-limit reset bug (Stage 12).
