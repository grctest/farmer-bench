# Gate 9 — Settled and durable

Lot removal, donation id, fines, indemnity, liabilities and NAV post once and survive snapshots, replay and year rollover. Evidence class: **source-verified**; replay not re-probed.

| Settlement | Once mechanism | Evidence |
|---|---|---|
| Waste duty | `wasteChargeOnceKey(kind, coordinate)` passed to `postLedgerEntry`, which skips a posting whose `onceKey` already exists | `ledger.ts#postLedgerEntry` (147-159); `waste-system.ts#chargeWasteDuty` |
| Spill liability | `wasteLiabilityStamp(spillId, yearIndex)` + `wasteChargeOnceKey('spill-penalty', ...)` | `waste-system.ts:523-546` |
| Notice fine | per-year-per-day marker + once key | `waste-system.ts:598-618` |
| Unsafe forage disposal | per-lot-per-year stamp + once key | `#chargeUnsafeForageDisposalOnce` |
| Refused lot disposal | `refused-lot-disposal:<lotId>` | `food-safety.ts#disposeRefusedLot` |
| Contaminated eggs | `contaminated-egg-disposal:<lotId>` | `food-safety.ts#disposeContaminatedEggs` |
| Dead-stock disposal | one care task per death pair | `predation.ts#chooseDisposalMethod`, `pairedDisposalClear` |
| Donation | transfer id `donation-<year>-<day>-<neighbour>-<sourceId>`; persisted receipt | `community.ts#deriveDonationTransferId`, `commitDonation` |
| Insurance prevented planting | `pp_claim:`, `pp_paid:`, `pp_acres:`, cumulative per crop/year and per policy/year | `insurance-engine.ts:574-640` |
| Uncovered obligation | once per year via `postUncoveredObligation` | `finance/obligations-night.ts:302` |
| Pollution-rider premium | one ledger posting at purchase | `manure.ts` `activate_pollution_rider` |

Snapshot durability: `writeSnapshotImpl` canonicalises once, dedupes `(run_id, tick, state_hash)` and re-verifies the hash on read (`persistence/snapshot-storage.ts`); the `applications` and `funds` arrays are ordinary persisted state fields, so once keys survive replay exactly like the lot stamps that produced them.

Year rollover: `waste_liability_posted:<spill>:<year>` and `pp_claim:<policy>:<event>:<year>` are year-scoped by design, so a new year opens a new posting (F08-02) while the old one remains in the ledger. Donation receipts persist through the nightly intake reset.

## Verdict

Gate 9 passes: no sampled disposal or claim path can double-post, and the year-scoped keys are explicit. The one economic consequence of the year scoping is F08-02.
