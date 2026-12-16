# Findings and fixes - feedlot cattle

All findings **source-verified**; no runtime probe. Shared livestock findings are also filed in
`01-beef-cow-calf/findings-and-fixes.md` (FB-01..FB-05).

## Resolved since prior audit

- Processor slot double-booking: **resolved**. `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking`
  refuses a load that would exceed `processorDailyCapacity` before head removal, keyed by
  `#processorSlotLedgerKey`.
- Late-sale haircut: **resolved**. `#applyLateSaleDiscountCents` prices a late load at
  `PROCESSOR_LATE_SALE_DISCOUNT_SHARE` (5%).
- Manure handling wage for feedlot: **still open** (FL-01).
- Disposal compounding escalation: **still open** (FL-02, same as FB-05).

## FL-01 (Medium) - Manure handling wage is not posted for feedlot

- **Where**: `src/farmbench/engine/livestock-tick.ts` Night block
  `if (night && herd.speciesId === 'swine' && headAfterFox > 0)`; constant
  `src/farmbench/engine/livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY`.
- **Evidence**: feedlot manure accrues (`#DAILY_MANURE_KG_PER_HEAD`) and pen cleaning is priced,
  but the published per-head handling wage posts only for swine.
- **Ledger/NAV effect**: feedlot upkeep is understated by 1 cent/head/day.
- **Fix**: remove the swine-only guard or publish a species table and document exemption.
- **Positive regression**: swine still posts. **Negative**: feedlot with head > 0 posts the wage.

## FL-02 (Medium) - Disposal compounding posts once per death movement

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` called from
  `src/farmbench/engine/finance/lifecycle-night.ts`.
- **Evidence**: settled movement keys skip the herd on every later Night, so `daysLate` growth is
  never charged again; `enableDisposalCompounding` is declared but unread.
- **Fix**: charge the delta per movement/day ordinal, and either read or delete the flag.
- **Positive regression**: first stale Night posts `charge(1)`. **Negative**: next Night posts
  `charge(2)-charge(1)`; replay posts zero.

## FL-03 (Low) - No feedlot-specific animal fire consequence

- **Where**: shared herd-incident seam
  `src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents` and
  `#advanceHerdIncidentsNight`; no feedlot barn fire handler.
- **Evidence**: fire enters as a generic incident (health/condition/feed debit until paid
  cleanup), not a feedlot structure/cattle-specific loss.
- **Fix**: either wire barn-fire events to feedlot herd and facility condition, or document the
  shared seam as the only path.
- **Positive regression**: no incident -> no debit. **Negative**: a barn fire seeds one incident
  and a paid cleanup clears it once.
