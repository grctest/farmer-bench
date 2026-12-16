# Stage 7 - NAV visibility

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/scoring.ts#collectRawSums` ecosystem bucket (818-820), `#defaultEcosystemCreditsCents` (279), `NAV_BUCKET_BASES` (141), `FORCED_LIQUIDATION_HAIRCUTS` ecosystem credits 0.5.

## What works

`collectRawSums` includes `ecosystemCredits` from `defaultEcosystemCreditsCents`, which consumes `ecosystemCreditsNavCents` (verified, unsettled records at programme price minus registry fee). The bucket is labelled `basis` and is carried in both the holding and forced bases, so credit value is scored rather than invisible - and is not double-counted with settled cash because `ecosystemNavCents` returns zero once settled.

## What is broken

Nothing: the NAV read and the settlement marker are the same authority.

## Fix

None.
