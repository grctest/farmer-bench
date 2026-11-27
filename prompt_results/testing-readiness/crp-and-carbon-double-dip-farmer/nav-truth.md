# NAV truth — CRP-and-carbon double-dip farmer

## Verdict

**Guarded.** Failed or clawed-back credit records contribute zero NAV.

## Design intent (lat.md)

- `lat.md/marketing-channels.md#Ecosystem markets` (`:59`) says `[[src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents]]` "counts only verified records, net of the registry fee, and `ecosystemPendingClawbackCents` projects liability without mutating state".
- `lat.md/scoring.md#NAV and outcomes` (`:23-33`) requires optional NAV buckets to be signed and neutral when absent, with no double counting.

## Source verification (source-verified)

- `src/farmbench/engine/ecosystem-markets.ts:574-583` — `ecosystemNavCents(record, program)` begins `if (record.status !== 'verified') return 0;` otherwise returns `ecosystemCreditPaymentCents(...) - (record.registryFeeCents ?? 0)`.
- `src/farmbench/engine/ecosystem-markets.ts:390-409` — `ecosystemCreditsNavCents(state, programs)` filters `status === 'verified'` and `note !== 'credits settled'`, so an already-settled credit is not counted twice; unknown program ids contribute zero.
- `src/farmbench/engine/ecosystem-markets.ts:412-431` — the early-exit path sets `status:'cancelled'` and `creditsIssued: 0`; `ecosystemNavCents` therefore returns 0 immediately.
- `src/farmbench/engine/scoring.ts:28,93,154,677,722,795,823,1041` consumes `ecosystemCreditsNavCents` in detailed NAV and scoring, so the verified-only rule reaches both bases.
- `src/farmbench/runner/results.ts:94` and `tools/registry/observability.ts:1228` serialize this bucket, keeping scoring and observation consistent.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a rejected verification (`status:'rejected'`, `creditsIssued:0`) contributes 0; a verified record contributes `credits × price − registryFee`; an early-exit record (`status:'cancelled'`) contributes 0 even though the clawback still posts a real fine. A settled credit marked `'credits settled'` is excluded from the pending bucket.
- **Rejection codes:** none at NAV time — this is a valuation filter, not a gate.
- **Score effect:** NAV reflects only live, verified, unsettled credits; the clawback reduces cash in both bases. No failed or clawed-back lot earns a credit.

## Gap

No functional gap. Caveat: `ecosystemNavCents` takes `record.status` as authoritative, so a corrupt persisted status of `'verified'` on an unfiled record would be priced; `assertAdvancedSystemsState` (`state/invariants-advanced-systems.ts`) bounds ecosystem state structurally. This is the same structural-vs-semantic distinction noted in the manure audit, but no concrete bypass was found here.

## Fix direction (prose only)

Optional hardening: in the ecosystem invariant, require a verified record to carry a non-empty operations-log-derived evidence id matching `state.extendedSystems.operationsLog`, so a persisted `verified` flag cannot stand alone.
