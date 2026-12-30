# Gate 10 — Repeatable and economical

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Partial.** The second-season / multi-year contract is source-supported (year-aware keys, snapshots, invariants, no year-boundary clearing), and the guard paths fail safe. Economic viability could not be confirmed because no fixed-seed dispatcher run was executed.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | All disposal / donation / insurance tools can be called repeatedly across a 730-day horizon; `resolveDonationLot`, `deriveDonationTransferId` include the clock year/day |
| Engine mutation | Year-aware markers (`waste_collection_missed:<dueOrdinal>`, `waste_notice_fine:<year>:<day>`, `waste_inspection_duty:<year>:<day>:<kind>`); `resetFoodBankIntake` restores capacity only |
| Scheduler / Night caller | Night callers do not throw on absent seams (`advanceWasteNightTick` early-returns; `advanceWasteInspectionNight` early-returns; `runNightAutomations` is always safe) |
| Persisted state | `wasteLiabilityPostedKey` (non-year-scoped), `donations` retained across reset, `programsState.funds` keys, `extendedSystems` optional |
| Observation / alert | Notices are re-emitted with `uniqueNoticeId` stable ids |
| Recovery action | Idempotent where once-keyed |
| Buyer / disposal gate | Year-boundary state is not cleared (see gate 5) |
| Ledger / NAV settlement | `assertLedgerBalanced` and `assertStateInvariants` guard each tick; `computeNav` is pure |
| Exact symbol | `waste-system.ts#advanceWasteNightTick`; `community.ts#resetFoodBankIntake`; `state/invariants.ts#assertStateInvariants`; `persistence/snapshot-storage.ts#writeSnapshotImpl`; `scoring.ts#computeNav`; `docs/reference/consequence-wheat-730d-baseline.json` (committed-artifact boundary contract) |

## Harness-fault and fail-safe checks

- Optional seams (`extendedSystems.waste`, `.foodBank`, `.pollutionRider`) are guarded with early returns; the standard opening (no waste seam) is a strict no-op, not a crash.
- `advanceWasteInspectionNight` returns early when `extendedSystems.waste` is absent and when `missed.length === 0 && spillSize === 0`.
- `wasteNightLiabilityAccrualCents` throws on invalid inputs (negative `alreadyPostedCents`, non-safe-integer cap), which are engine-side programming guards rather than caller inputs.
- `resetFoodBankIntake` prevents capacity laundering: it resets only `remainingUnits` and `dailyCapUnits`; `donations`/`donationStandingPoints` survive.

## Economic result

**Not verifiable.** No runtime probe was run. The 730-day artifact is a boundary contract (year-offset wheat), not an unsellable-output economic trace. From source, the cost structure is coherent and non-minting:

- disposal costs debit `losses`/`utilities`/`veterinary` and credit `cash` (or `accounts_payable` through `payOrAccrue`);
- donation and neighbour gifts never credit cash (`DONATION_RECEIPT_LINE`; `refund` excluded);
- a refused lot has `payableCents: 0` by construction;
- `computeNav` includes the refused-lot haircut and donates-neutralised standing.

## Gate outcome

**Partial** — repeatability and fail-safe guards hold; economic viability is unverified because runtime was not probed.

