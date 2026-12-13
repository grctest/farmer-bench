# Verification

## Method

1. Read the named docs: `livestock-systems.md`, `livestock.md`,
   `nutrient-herd-detail.md`, `community-welfare.md`,
   `environmental-systems.md`, `crops.md`, `events-markets.md`,
   `marketing-channels.md`, `tool-catalog.md`, `tool-plumbing.md`,
   `tool-domains.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`,
   plus `README.md` and `CHANGELOG.md`.
2. Re-derived from source first: `species-husbandry.ts` (chore table and
   gates), `routine-husbandry.ts`, `herd-work.ts`, `animal-enterprises.ts`
   (`shearWool`), `livestock-husbandry.ts` (`applyWoolClip`,
   `shearReliefActive`), `care.ts` (shear stamps), `grazing.ts`,
   `housing-grazing.ts`, `predation.ts`, `livestock-sale-gate.ts`, the parasite
   handler, and the registry callers.
3. Searched each named symbol for callers and spot-checked success and
   rejection branches. Every named symbol in the prompt exists at a current
   owner path.

## Evidence classes

| Claim | Class |
| --- | --- |
| Tool registration, gates, Night wiring, wool annual authority | source-verified |
| Reference-year profitability | committed-artifact (dated) - not applied to this persona |
| A 365-day sheep margin / runtime outcomes | NOT CLAIMED - not re-probed |

## Not re-probed

No test suite, full check chain, dispatcher probe or live model provider was
run. The audit frame (seed `farmbench-audit-12`, standard ruleset, individual
livestock detail, standard opening, 365 days) is declared for a future probe,
not executed. Technical support and economic viability are reported
separately.

## Environment

- No EIO was encountered.
- `rg` is unavailable; the built-in grep tool was used.
- `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`
  and `navigation.md` are absent from this checkout's `lat.md/`; treated as the
  post-remediation doc set.

## Scope

Agentic farming operations only; owner fatigue treated as an operational
capacity constraint. No source, test, catalog, config or `lat.md/` file was
modified.
