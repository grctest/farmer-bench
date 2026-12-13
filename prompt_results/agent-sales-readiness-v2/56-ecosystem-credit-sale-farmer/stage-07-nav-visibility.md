# Stage 7 - NAV visibility: is `ecosystemNavCents` scored?

## Intended

Credit value should either be a NAV bucket or explicitly invisible.

## Source

- `ecosystemNavCents` (`ecosystem-markets.ts:773-782`) = payment for verified credits minus registry fee; zero unless verified.
- `ecosystemCreditsNavCents` (`:582-599`) sums verified, unsettled records.
- `scoring.ts`: `ecosystemCredits` is a real NAV bucket (`RawNavSums.ecosystemCredits`, `:95`, `ASSET_BUCKET_SEMANTICS` at `:227`, pricer at `:332` via `defaultEcosystemCreditsCents`, fallback to the stored quote). It is `optIn: false`, so it scores by default.
- `get_ecosystem_markets` computes per-record `navCents` with `ecosystemNavCents` directly (`advanced-systems.ts:303`), without the settled filter.

## Assessment

The prompt's premise ("no scored NAV bucket") no longer holds: the bucket exists and feeds `assembleNav`. Two readout defects:

- F4 (medium): `get_ecosystem_markets` reports NAV for records already settled (cash booked), double-counting them in the readout, while `ecosystemCreditsNavCents` correctly excludes settled records. Fix: use `ecosystemCreditsSettled` in the read tool, as the scoring path does.
- Registry fee is subtracted from NAV (`ecosystemNavCents`) although it was already expensed to `professional_fees` at enrolment (`advanced-systems.ts:1995-2020`); conservative, not a leak - note only.

Runtime: not re-probed.
