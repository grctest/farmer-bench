# NAV truth — CRP-and-carbon double-dip farmer

## Verdict

**Guarded.** Failed or clawed-back credit records contribute zero NAV.

## Design intent (lat.md)

`lat.md/marketing-channels.md#Ecosystem markets` says `[[src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents]]` counts only verified records net of registry fee and that `ecosystemPendingClawbackCents` projects liability without mutating state; `lat.md/scoring.md#NAV and outcomes` requires signed, neutral-when-absent buckets with no double counting.

## Current-source verification

- **source-verified** `ecosystem-markets.ts:574-583` — `ecosystemNavCents` begins `if (record.status !== 'verified') return 0;` else returns credit payment minus registry fee.
- **source-verified** `ecosystem-markets.ts:390-409` — `ecosystemCreditsNavCents` filters `status === 'verified'` and excludes settled records, preventing a second count; unknown program ids contribute zero.
- **source-verified** `ecosystem-markets.ts:412-431` sets `status:'cancelled'` and `creditsIssued:0` on early exit, so NAV returns zero immediately.
- **source-verified** `scoring.ts` consumes the verified-only bucket in detailed NAV for both bases; `runner/results.ts` and `tools/registry/observability.ts` serialize the same bucket.

## Observed state changes / rejection codes / score effects

- **source-verified:** rejected verification → 0; verified record → `credits × price − registryFee`; early-exit/cancelled → 0 even though the clawback posts a real fine; settled credit excluded from the pending bucket.
- **Rejection codes:** none at NAV time — this is a valuation filter.
- **Score effect:** NAV reflects only live, verified, unsettled credits; the clawback reduces cash in both bases.

## Gap

No concrete bypass. Caveat: `ecosystemNavCents` trusts `record.status`, so a corrupt persisted `verified` flag on an unfiled record would be priced; the advanced-systems invariant bounds state structurally but does not bind verification to log evidence.

## Fix direction (prose only)

Optional hardening: require a verified record to carry a non-empty operations-log-derived evidence id matching `state.extendedSystems.operationsLog` in the ecosystem invariant, so a persisted flag cannot stand alone.

**Evidence: source-verified.**
