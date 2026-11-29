# Findings and fixes — pollination-contract-timing farmer (current-source re-run)

Severity-ranked against HEAD `b170effb`. Evidence: `source-verified`, `runtime-probed` (Node v26 TS-stripping), `committed-artifact`. No live model provider invoked.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F38-02 | MEDIUM | Contract acceptance relocates hives for free (no cost/stress/briefing) | `source-verified` | `tools/livestock/registry-apiary-contracts.ts:446-458` |
| F38-03 | MEDIUM | Offer IDs embed mutable GDD-derived days → STALE_OFFER | `source-verified` | `tools/livestock/registry-apiary-contracts.ts:186,204,330-348,369-383` |
| F38-04 | LOW | Settlement basis omitted from `get_apiary_quality` | `source-verified` | `tools/registry/foundation.ts:609-663` |

### F38-02 — MEDIUM — free hive relocation

`accept_contract` writes `apiarySeams.fieldId` for every rented colony at signing (`:446-458`) without `repositionCost`, `hiveMoveStress` or `requireStandPlan`, all of which a `manage_bees place/reposition` would require. **Fix:** route assignment through the place/briefing gate or charge cost/stress and require a stand plan; otherwise document and publish the basis.

### F38-03 — MEDIUM — unstable offer identity

`offerId` includes `startDay`/`endDay` derived from GDD (`:186,204`); as GDD accrues the window shifts and the prior id fails, producing `STALE_OFFER` (`:330-348`) or `POLLINATION_WINDOW_ELAPSED` (`:369-383`). **Fix:** stable field-year id with mutable window in the payload; reuse `pollinationOfferKey`.

### F38-04 — LOW — settlement basis missing from quality

`foundation.ts#apiaryQuality` lacks `bloomOverlapDays`/`deliveryBasis` carried by `ApiaryObservation`. **Fix:** add both from the matched contract.

## Previously reported, now fixed (no longer reproducing)

- **No profitable timing season** — `lotLens('pollination-contract-timing-farmer', …, 'timed','missed')` at `lifecycle-drivers-environmental.ts:914`. `committed-artifact`.
- **Offers always generic nectar window** — GDD-projected crop-bloom offers at `registry-apiary-contracts.ts:79-143,184-199`; nectar fallback only without fields. `source-verified`.
- **Full fee without flowering** — settlement requires `flowering` + `bloomOverlapDays > 0` (`bees.ts:1468-1491`). `source-verified`.
- **Booking fee fallback** — `POLLINATION_BOOKING_FEE_SHARE=0.25` applied and invariant-checked (`apiary-booking-fee.ts:2`; `bees.ts:1537-1547`). `runtime-probed`.

## Working mechanics

`activePollinationContractColonyIds` tracking live (`bees.ts:640-656`); `stageForGdd` consulted at settlement (`bees.ts:1474-1484`); settlement/ledger/standing fire (`bees.ts:1517-1669`); observation publishes overlap/delivery basis (`observe-views.ts:2107-2114`).
