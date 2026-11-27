# Stage 6 — Payback

Question: does energy capital genuinely pay back over a season, and is that visible?

## Design intent

`lat.md/enterprise-economics.md` treats field-to-energy as a this-year profit enterprise with priced capital; `get_enterprise_status` advertises payback and NAV delta.

## What works (source-verified)

- `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears` (`:374-377`) returns `capitalCentsPerAcre / annualRevenueCentsPerAcre` = 7.5 years for solar and 8.75 for wind. `#energyNavDeltaCentsPerAcre` (`:379-395`) combines resale share + one year revenue − capital − decommission share.
- Settlement stores provenance that could drive a realized payback: `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` (`:866-871`), and `get_enterprise_status` publishes the static figures plus `conditionFactor` (`tools/registry/diversification.ts:517-523,540-563`).

## What is broken / missing for an AI agent

- The advertised payback and NAV delta ignore the metered kWh actually settled and the structure condition derate. A 10-acre site at the runtime-probed 1.36M cents of first-year cash against 9.0M cents capital is ~6.6 years, not the advertised 7.5; a damaged site is worse. No readout exposes that.
- Because the static ratio exceeds the 365-day horizon, an agent cannot tell from `get_enterprise_status` whether this year's settlement alone approached payback.

## How to fix

- Add `realizedEnergyPaybackYears(state, site)` = `capitalCents / max(1, tariff * lastSettledKwhGenerated)` and a condition-aware `realizedNavDeltaCentsPerAcre`; publish both in `get_enterprise_status` and settlement `data`.
- Keep the static catalog ratio as `catalogPaybackYears` for comparison, not as the only published number.
