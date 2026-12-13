# Stage 6 - NAV

Do credits enter NAV, or remain off the balance sheet?

## Source trace

- `ecosystemNavCents(record, program)` returns 0 unless `status === 'verified'`, else
  `creditPayment(program, creditsIssued) - registryFeeCents` (`ecosystem-markets.ts:773-782`).
- `ecosystemCreditsNavCents(state, programs)` sums that over verified, **unsettled** records,
  resolving each record's program from the catalog (`ecosystem-markets.ts:582-599`).
- `defaultEcosystemCreditsCents` prefers the catalog value and falls back to
  `settlementQuoteCents - registryFeeCents` for verified records whose note is not
  `credits settled` (`scoring.ts:298-322`).
- `assembleNav` applies the bucket and publishes the alias (`scoring.ts:940-941, 1022-1023`);
  `FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits` is 0.5 and the holding basis is 1
  (`scoring.ts:1101, 1133`); `NAV_BUCKET_BASES` labels it `basis` (`scoring.ts:160-161`).
- `get_nav_breakdown` exposes it as one reconciled row (`observability.ts:1420`).

## What works

- Verified, unsettled credits **do** enter both NAV bases: at par under holding, at a published 50% haircut under forced liquidation (matching the "structures/sensors/ecosystem credits 0.5" table in `lat.md/design-decisions.md#Gameability resistance`).
- The bucket is signed, neutral (zero) when the seam is absent, and carries an explicit basis label plus a recorded producer (`NAV_BUCKET_PRODUCERS`).
- Once settled, the record drops out of the scored bucket, so cash and NAV do not double count the same credit.
- The `get_nav_breakdown` row reconciles to `computeNav` like every other bucket.

## What is broken or missing for an AI agent

- **The agent-facing status NAV disagrees with the scored NAV** (`ECO-06`): `get_ecosystem_markets` sums `ecosystemNavCents` over every record including settled ones (`advanced-systems.ts:303, 320-324`), while scoring filters settled records (`ecosystem-markets.ts:586-590`). After settlement the tool still reports the credit as an asset.
- **The fallback settled test is inconsistent** (`ECO-13`): `defaultEcosystemCreditsCents` excludes only the free-text note marker, whereas `ecosystemCreditsSettled` also accepts typed `settledYearIndex`/`settledDay`. A record settled by the Night path carries both, so it is excluded either way today; a future writer that stamps only the typed fields would be excluded from the catalog path but counted by the fallback.
- **Verified-but-unpriced records can enter at zero value**: a legacy verification without `settlementQuoteCents` relies on `creditsIssued × catalog price` through the catalog path; if the program id is unknown to the catalog the record contributes nothing while still showing `verified`.

## Readiness

NAV inclusion is live and basis-correct. The read-side status tool is the weak point, not the scoring bucket.

## Fixes

`findings-and-fixes.md` ECO-06, ECO-13.
