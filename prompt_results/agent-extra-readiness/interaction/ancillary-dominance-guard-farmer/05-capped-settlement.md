# Stage 5 — Capped settlement

Does a capped-but-accepted call still post real cash/receivables rather than zero or a notice?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: "a capped or loss-making job still posts the real cash movement and returns `OK`"; `lat.md/finance-night.md`: settlement feeds NAV.

## Source-verified

- `finance.ts#record_ancillary_income:2160-2240` builds `netCents` from capped `recordedCents` minus costs/liability; the normal branch posts balanced ledger entries and derives `finance.cashCents` from the ledger cash balance (`:2300-2345`). **[source-verified]**
- A call clipped to the cap still posts the clipped amount; the zero post only occurs when `recordedCents === 0 && costCents === 0 && liabilityCents === 0` (`:2210-2227`) or when cap/season headroom is already exhausted (`:2156-2159`, `:2354-2373`). **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`cappedAncillaryIncomeCents(20000,'morning')` returns 6,000¢ (not zero and not a notice), which is the value the tool settles. **[source-verified]**

## Verdict

**Works.** Capped calls post real cash. The remaining defect is that a fully exhausted call returns `OK` with zero cash (F2).
