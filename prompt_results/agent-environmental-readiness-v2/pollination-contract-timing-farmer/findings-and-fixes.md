# Findings and fixes — pollination-contract-timing farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The profitable timing lens, GDD-projected offers, flowering-gated settlement and booking-fee fallback are resolved. Three findings remain (2 medium, 1 low): contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F38-02 | MEDIUM | Contract acceptance relocates hives for free (no cost/stress/briefing) | `[source-verified]` | `tools/livestock/registry-apiary-contracts.ts:446-458` |
| F38-03 | MEDIUM | Offer IDs embed mutable GDD-derived days → `STALE_OFFER` | `[source-verified]` | `tools/livestock/registry-apiary-contracts.ts:186,204,330-348,369-383` |
| F38-04 | LOW | Settlement basis omitted from `get_apiary_quality` | `[source-verified]` | `tools/registry/foundation.ts:609-663` |

### F38-02 — MEDIUM — Free hive relocation

`accept_contract` writes `apiarySeams.fieldId` for every rented colony at signing without `repositionCost`, `hiveMoveStress` or `requireStandPlan`, all of which a `manage_bees place/reposition` requires.
**Fix:** route assignment through the place/briefing gate or charge cost/stress and require a stand plan; otherwise document and publish the basis.
**Regression scenarios:** positive — accepting a distant contract charges a move and requires a stand plan; negative — hives teleport for free.

### F38-03 — MEDIUM — Unstable offer identity

`offerId` includes `startDay`/`endDay` derived from GDD; as GDD accrues the window shifts and the prior id fails, producing `STALE_OFFER` or `POLLINATION_WINDOW_ELAPSED`.
**Fix:** use a stable field-year id with a mutable window in the payload; reuse `pollinationOfferKey`.
**Regression scenarios:** positive — an offer accepted after GDD accrual still resolves; negative — the same offer id goes stale as the window shifts.

### F38-04 — LOW — Settlement basis missing from quality

`foundation.ts#apiaryQuality` lacks `bloomOverlapDays`/`deliveryBasis` carried by `ApiaryObservation`.
**Fix:** add both from the matched contract.
**Regression scenarios:** positive — the status tool shows why a contract paid out; negative — settlement basis is only in observation.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| No profitable timing season | RESOLVED `[committed-artifact]` | `lotLens('pollination-contract-timing-farmer', …)` at `lifecycle-drivers-environmental.ts:914` |
| Offers always generic nectar window | RESOLVED `[source-verified]` | GDD-projected crop-bloom offers (`registry-apiary-contracts.ts`); nectar fallback only without fields |
| Full fee without flowering | RESOLVED `[source-verified]` | settlement requires `flowering` + `bloomOverlapDays > 0` (`bees.ts`) |
| Booking fee fallback | RESOLVED `[runtime-probed]` | `POLLINATION_BOOKING_FEE_SHARE=0.25` applied and invariant-checked (`apiary-booking-fee.ts`, `bees.ts`) |

## Evidence chain (no fix needed)

`activePollinationContractColonyIds` tracking live; `stageForGdd` consulted at settlement (`stageForStandGdd` in current source); settlement/ledger/standing fire; observation publishes overlap/delivery basis. No live provider or full suite was run.
