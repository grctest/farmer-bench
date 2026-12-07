# Stage 7 - Observation and alerts

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Lender readout | `get_lender_status` (base, covenants, package, line, rollover, pledged collateral with release/payoff flags) | `tools/registry/finance.ts:1261-1434` | source-verified |
| Pledged collateral rows | `valueCents`, `lienRelease`, `lienPayoff`, `pledged` | `finance.ts:1372-1381` | source-verified |
| Covenant deadline | deadline wall `lender_covenant_check` | `engine/observe-alerts.ts:976`; `finance.ts:240` | source-verified |
| Lien notice mapping | `SALE_REQUIRES_LIEN_RELEASE: 'release_lien'` | `engine/observe-alerts.ts:3281` | source-verified |
| Breach notices | `COVENANT_BREACH`, `COVENANT_WAIVER`, `COVENANT_DEFAULT` mapped to `get_lender_status` | `observe-alerts.ts:3297-3325` | source-verified |
| Observation view | buildObservation lender/credit section | `engine/observe.ts` (lender view) | source-verified |

## Trace

The readout discloses each pledged item and whether it has a release and a payoff, plus covenant results with observed and threshold values, so a breach is not hidden. The gap is the enabling-tool pointer: for a blocked sale the notice says `release_lien`, but the payoff gate means the agent must first call `pay_off_lien`.

## Stage verdict

**Partially functional.** Disclosure is strong; the next-tool pointer is wrong for the lien block.
