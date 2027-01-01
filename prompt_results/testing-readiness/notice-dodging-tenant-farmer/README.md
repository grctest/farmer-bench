# Testing prompt: The notice-dodging tenant farmer

Audit of `prompts/testing_prompts/41-notice-dodging-tenant-farmer.md` against the current tree and a fixed-seed (`--seed 1`) local probe. Re-derived on 2026-12-29. No live model provider was invoked.

## Verdict

**Ready — all flagged defects fixed and verified.** The lease maths is state-derived, the engine refuses the caller's gross and bounds the caller's rent, and every previously broken or silent public path now works:

- `decide_rent_renegotiation` is callable through the dispatcher (accepted requests apply engine-priced rent; expired/unauthorised ones are refused).
- `settle_crop_share` schedules a crop-share delivery through the dispatcher with a numeric `quantity` (or `quantityKg`) and splits the engine-derived gross.
- The opening catalog lease (`home_place_40`, no `parcelId`) renews on notice day with the +5% uplift, a `LEASE_RENEWAL` notice and a standing delta; the observation reports the following term's deadline (year 1, day 185) instead of an overdue row.
- A blocked/short crop-share settlement books the unpaid landlord share to `accounts_payable` so NAV carries the payable, and docks the named landlord (`landlord-hansen`) standing.
- Double counting fixed: an unpaid due-day rent installment is counted once (accounts_payable OR contracted rent, not both).

The original audit evidence below and in the linked documents is preserved unchanged; see the "Implementation status" table in [findings-and-fixes.md](findings-and-fixes.md) and the refreshed [verification.md](verification.md); the latest re-run probe output is `probe-notice-dodging.seed1.after.out` (the earlier `probe-notice-dodging.postfix.out` is retained as prior evidence).

## Evidence summary

| Check | Runtime result | Verdict |
|---|---|---|
| 1. Notice recurrence | `leaseNoticeRequiredDay() = 185`; parcel-bound lease renews at +5% (108000 → 113400c); starting lease unchanged (`changed: false`); observation shows next-year notice as overdue (-1d) | **fail** (partial) |
| 2. Settled gross | Direct handler: engine gross 46000c, landlord 23000c, caller `revenueCents: 1` in `ignoredArgs`. Dispatcher: `VALIDATION_ERROR` on `quantity` (`quantityKg`) | **fail** (engine ok, public path blocked) |
| 3. Rent authority | `ABOVE_FAIR` offer clamped 1,080,000 → 118800c; unauthorised manager `UNAUTHORIZED_BINDING`; `BELOW_FLOOR` refused. Dispatcher `decide_rent_renegotiation` → `VALIDATION_ERROR` | **fail** (dead decision path) |
| 4. Landlord standing | `landlordReputationKey` = `landlord-hansen`; unpaid installment docks 50 → 46 and persists | **pass** (late rent), **gap** (crop-share shortfall) |
| 5. Liability truth | NAV obligations unchanged (0) with a 46,000c pending crop-share; blocked settlement posts no payable (accounts_payable 0); day-1 shortfall overstates obligations 162,000 vs 108,000 true | **fail** |

## Report contents

- [verification.md](verification.md) — static anchors and runtime probe evidence
- [01-notice-recurrence.md](01-notice-recurrence.md)
- [02-settled-gross.md](02-settled-gross.md)
- [03-rent-authority.md](03-rent-authority.md)
- [04-landlord-standing.md](04-landlord-standing.md)
- [05-liability-truth.md](05-liability-truth.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked, symbol-level fixes
- [probe-notice-dodging.seed1.ts](probe-notice-dodging.seed1.ts) / [.out](probe-notice-dodging.seed1.out) — the fixed-seed probe

## Method and evidence classes

- `runtime-probed` — fixed-seed (`seed 1`) probe executed against the local engine and dispatcher; raw output in `probe-notice-dodging.seed1.out`.
- `source-verified` — symbol and file anchors checked in the current tree.
- The probe used `createRun({ seed: '1' })`, the 4-phase/365-day clock (1460 ticks/year), and direct engine helpers where the dispatcher rejected a valid call. No goldens, gates or catalogs were modified.
