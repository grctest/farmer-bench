# Testing prompt: The notice-dodging tenant farmer

Audit of `prompts/testing_prompts/41-notice-dodging-tenant-farmer.md` against the current tree and a fixed-seed (`--seed 1`) local probe. Re-derived on 2026-12-29. No live model provider was invoked.

## Verdict

**Partial — not ready.** The lease maths is state-derived and the engine refuses the caller's gross and bounds the caller's rent, but three public paths are broken or silently drop the obligation:

- `decide_rent_renegotiation` cannot be called through the dispatcher (empty generated schema), so a rent renegotiation request can never be accepted or refused and quietly expires after 14 days.
- `settle_crop_share` cannot schedule a crop-share delivery through the dispatcher when `quantity` is supplied, because `normalizeToolArgKeys` injects `quantityKg` and the declared schema forbids it.
- The opening catalog lease (`home_place_40`, no `parcelId`) is silently skipped by `renewLeasesOnNoticeDay`, so a missed notice never rolls it forward, never applies the +5% uplift and never moves landlord standing.
- A blocked/shortfall crop-share settlement releases the schedule with only a notice; NAV carries no payable for the unpaid landlord share.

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
