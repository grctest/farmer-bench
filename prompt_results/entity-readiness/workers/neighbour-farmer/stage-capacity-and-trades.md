# Stages 4, 5 and 6 — Shared capacity/elevator slots; task assignment/review/delegation of trades; prices/terms/settlement

## Verdict
- Stage 4 (shared capacity): **Partially functional**.
- Stage 5 (trade assignment/review/delegation): **Fully functional** at the source level.
- Stage 6 (prices/terms/settlement): **Partially functional**.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | elevator queue | unified farm + NPC queue | `elevator.ts` | slot consumption | tick | bookings | idle cost | freight/dockage | `elevator.ts:1385-1410` | source-verified |
| 4 | contractor capacity | physical pool | `contractor-capacity.ts` | reserves crew | Night | reservations | capacity readout | contractor cost | `contractor-capacity.ts:268` | source-verified |
| 4 | NPC capacity summary | `competitorArenaSummary` | competitor arena | reads arena | tick | competitor state | public rows | NPC NAV | `competitor-arena.ts:193-243` | source-verified |
| 5 | `trade_with_neighbour` | validates neighbour, goods, standing | community registry | inventory/cash | — | state | OK / refusal codes | `postLedgerEntry` | `tools/registry/community.ts:859` | source-verified |
| 5 | `share_equipment` | machine must exist, not on loan | community registry | loan record, machine `onLoanTo`, fee | — | `communityEquipmentLoans` | `UNKNOWN_MACHINE`, `MACHINE_ON_LOAN` | cash credit (lend) / debit (borrow) | `tools/registry/community.ts:1137-1260` | source-verified |
| 5 | `return_equipment` | open loan | community registry | closes loan, clears `onLoanTo` | — | loans | `UNKNOWN_LOAN`, `NEIGHBOUR_MISMATCH` | none | `tools/registry/community.ts:1267-1340` | source-verified |
| 5 | delegation | `ORG_OWNER_ID='W-owner'` | delegation | authority check | — | — | rejection | none | `delegation.ts:32` | source-verified |
| 6 | terms | `communityTermsMultiplier` | community | price from standing | trade handler | standing | disclosed in report | `postLedgerEntry` | `community.ts:150`; `tools/registry/community.ts:859` | source-verified |
| 6 | food-safety gate | `neighbourSaleBlock` | community | refuses held/unsound lots | trade handler | lot holds | `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`, etc. | no cash on refusal | `community.ts:388` | source-verified |

## Trace
Neighbour trades go through a handler that validates the neighbour, resolves the lot, applies the
food-safety gate (`neighbourSaleBlock`) and the standing-derived terms multiplier, then posts cash
and inventory. Equipment sharing persists a loan with a due day and condition, charges or pays the
engine-derived fee (caller `feeCents` is ignored), and return closes the loan and releases the
machine. The elevator queue is shared between the farm and NPC arena bookings
(`elevator.ts:1385-1410`), and contractor capacity is a shared physical pool
(`contractor-capacity.ts`).

## Limits
- **[Corrected in enhancement pass]** The 35%/6-machine/3-crew NPC figures ARE Hansen-specific:
  they come from `npc-hansen` in `src/farmbench/catalog/data/competitors/competitors.json:5-17` and
  are carried per competitor by `src/farmbench/engine/competitor-arena.ts:81-101`; the summary is
  `competitorArenaSummary` (`:193`). The original text called them generic aggregate values.
- **[Corrected in enhancement pass]** Slot contention between the player and `npc-hansen` is
  represented: `elevatorSlots` books each catalog competitor's contractor share
  (`src/farmbench/engine/competitor-arena.ts:110-120`). Whether it is *contested* fairly at runtime
  was not probed. Partial.
- I did not trace a caller path that can override the standing-derived price; the handler appears to
  compute it. Settlement to receivables for neighbour trades was not individually re-read.
- **[Corrected in enhancement pass]** `trade_with_neighbour` has no standing precondition or
  hostile-standing refusal (`src/farmbench/tools/registry/community.ts:865-1131`); low standing only
  worsens price/terms. The matrix row above that says "standing precondition" overstates the gate.
