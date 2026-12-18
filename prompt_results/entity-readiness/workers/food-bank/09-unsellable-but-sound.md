# Stage 9 — Specific duty: unsellable but sound produce

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

The outlet is specifically for produce that cannot be sold at a grade but remains sound — not a backdoor premium channel. A lot rejected by `buildSettlementTicket` or a spot buyer for grade reasons can still be donated if it passes safety, and the donation's standing effect is distinct from any sale price.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified — FB-L4 doc/gate drift |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `donate` description at `tools/registry/community.ts:1390-1391` advertises "Sound unsellable lots are accepted". Provider schema admits product/lot/quantity; no `wasRejectedBySale` or grade argument is declared for donation.
- **Registration and availability predicate.** Single order-87 community entry, phase `M/A/E`.
- **Handler.** Product branch accepts any lot with quantity and passing gates (`resolveDonationLot` 1419; safety 1467; no prior-sale-rejection check). `disposeRefusedLotForDonation` (226–265) sends *unsound* refused fruit/flower lots to paid disposal rather than donation — the soundness boundary, not unsellability, is the actual gate.
- **Engine mutation.** `lot.quantity`/`valueCents` reduced; standing +8 fixed; no price-derived gain. A grade-rejected-but-sound lot (e.g. `refusalReason` absent but low grade) donates normally; a lot with `refusalReason` is blocked as `UNSOUND_LOT` by `lotGradeHoldQuarantineBlock` (619–623).
- **Scheduler/Night caller.** None at call time.
- **Persisted state and invariants.** Lot grade/refusal fields; `DonationRecord.standingGain` fixed by branch, not market price.
- **Observation/alert.** No advisory flag distinguishes "sound but unsellable" from "sound and saleable"; `get_community` shows lot/standing after the fact.
- **Ledger/NAV settlement.** Product gift posts no sale price, no `buildSettlementTicket`, no receivable; standing effect is a fixed +8 independent of grade/price.
- **Exact source symbols.** `tools/registry/community.ts#donate`, `#disposeRefusedLotForDonation`; `engine/community.ts#resolveDonationLot`, `#donationOutletDecision`; `engine/food-safety.ts#lotGradeHoldQuarantineBlock`; `engine/elevator.ts#buildSettlementTicket`; `engine/market-sale-paths.ts#CROP_QUALITY_REFUSED_CODE`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Grade-rejected but sound lot can be donated | source-verified | no sale-acceptance precondition; safety gate only | Confirmed |
| Donation standing effect distinct from sale price | source-verified | fixed +8/`min(12,...)` gain; no quote read | Confirmed |
| `buildSettlementTicket` not invoked for donation | source-verified | callers at community.ts:721/1091 and logistics only | Confirmed |
| Outlet specifically restricted to unsellable sound produce | source-verified | documented but no gate/advisory | **FB-L4** |

## Findings

FB-L4 (Low) — see [findings-and-fixes.md](findings-and-fixes.md). This is a doc/prompt-premise drift; the absence of a cash premium means it is not a backdoor channel.

## Verdict

**Partially functional.** The cash/non-cash and safety boundaries are correct; the "unsellable" specificity is documentation-only. Runtime not re-probed.
