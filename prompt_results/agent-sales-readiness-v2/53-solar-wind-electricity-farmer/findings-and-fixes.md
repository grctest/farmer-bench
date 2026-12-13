# Findings and fixes - 53 solar-wind-electricity farmer

| id | Severity | Title |
|---|---|---|
| FB-53-01 | Medium | Annual energy settlement has no due-day gate; full-season revenue can be collected on day 1 |
| FB-53-02 | Low | Enterprise retirement is all-or-nothing; no per-site divestiture |
| FB-53-03 | Low | `navDeltaCentsPerAcre` is an advisory one-year projection echoed as if it were NAV |

---

## FB-53-01 - Medium - Annual energy settlement has no due-day gate; full-season revenue can be collected on day 1

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (855-940: `due` checks only `lastSettledYearIndex` and the once key); `#energySeasonSolarMjTotal` (825-845 sums days 1..365); tool `src/farmbench/tools/registry/diversification.ts:261-300` (no day argument, computes the full season regardless of `state.clock.day`).
- **Why:** on day 1 an agent can collect the entire year's metered solar/wind revenue computed from the whole season's weather, before that weather has occurred. This is a timing/advance exploit and it makes the "daily weather" link observationally misleading (the agent is paid for future days). It also conflicts with the four-phase clock: revenue is not tied to elapsed production.
- **Exact fix:** settle only elapsed days - `energySeasonSolarMjTotal(state.clock.day, ...)` for solar and a wind mean over elapsed days - or add a published settlement due day (e.g., year end) and reject early settlement with `SETTLEMENT_NOT_DUE`/`enablingTool`. Keep the once key per site-year.
- **Positive regression scenario:** settling on day 1 returns a due error or a small elapsed-day revenue; settling after day 365 pays the full season once.
- **Negative regression scenario:** a second settlement in the same year still returns `ALREADY_SETTLED`.

---

## FB-53-02 - Low - Enterprise retirement is all-or-nothing; no per-site divestiture

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` (1369-1390: `assets` is every energy site or every digester); `src/farmbench/tools/registry/diversification.ts#retire_enterprise` (642-720: target only, no asset id).
- **Why:** an agent cannot retire one bad site while keeping a good one, so the only decommission path liquidates the whole enterprise. That blocks portfolio management the conversion tool allows (multiple sites).
- **Exact fix:** accept an optional `assetId`/`siteId` and retire only matching assets (keeping the pooled-payable discharge per asset), or document that retirement is intentionally enterprise-level.
- **Positive regression scenario:** retiring one site leaves the others earning and removes only its structure/field seam.
- **Negative regression scenario:** retiring without an asset id keeps the current enterprise-wide behavior.

---

## FB-53-03 - Low - `navDeltaCentsPerAcre` is an advisory one-year projection echoed as if it were NAV

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#energyNavDeltaCentsPerAcre` (382-397), used in the conversion response (780-800); NAV prices the structure and payable separately (`src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav`; `lat.md/enterprise-economics.md#Energy lifecycle`).
- **Why:** the projection adds one year of revenue to resale minus capital and decommission - it is not a NAV delta and has no settlement consumer. An agent could mistake it for the scored effect of conversion.
- **Exact fix:** rename the response field to `projectedFirstYearMarginCents` (or compute the true NAV delta from structure resale + payable), and keep the projection out of NAV-labelled fields.
- **Positive regression scenario:** the conversion response reports a projection label and the actual NAV change is available from `get_nav_breakdown`.
- **Negative regression scenario:** the underlying economics constants are unchanged.
