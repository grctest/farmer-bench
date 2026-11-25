# Stage 7 — Settlement ticket

The agent calls `record_ancillary_income` and must trust that the engine-derived quote is authoritative while caller-supplied price/units are rejected. **The tool is registered and posts a balanced ledger, but the engine quote is authoritative only after an offer exists, and the schema does not enforce that order.**

## What works

- `record_ancillary_income` is registered in `financeToolEntries` with action `record_ancillary`, domain `finance`, phase `M/A/E` (`src/farmbench/tools/registry/finance.ts:1625-1631`), so it is reachable through the dispatcher; finance is a `dry_run` domain, so an agent can preview mutations safely. [[lat.md/tool-domains#Tool domains#Registry groups]]
- The handler validates owner-hour conflicts (`finance.ts:1734-1748`), computes caps (`:1779-1790`), builds a balanced `postLedgerEntry` (`:1871-1949`) and rewrites `finance.cashCents` from the ledger (`:1950-1955`).
- When a matching posted offer exists, `rateCents`/`units` come from the offer key (`:1678-1693,1719-1724`) and caller price/units are ignored; the result echoes `grossCents`, `recordedCents`, `netCents`, `costCents`, `liabilityCents`, cap figures and dominance flags (`:1996-2014`). [[lat.md/tool-domains#Tool domains#Result codes]]
- Notice ids are deduplicated with `uniqueNoticeId` (`:1962-1964`), so repeated capped work cannot collide on the same day.

## What is broken or missing for an AI agent

- **F-01 — no offer means caller price is used.** The `?? numberArg(...)` fallback at `:1719-1724` accepts caller `rateCents`/`units` when `listedOffers.length === 0`; the only check is positivity (`:1725-1733`). The advertised "engine quote authoritative" property therefore fails in the default no-offer state.
- **F-07 — the closed schema has no offer-first constraint.** `input-schema-fallbacks.json` lists `offerId`, `rateCents` and `units` as peer keys for this tool, and `docs/reference/tools/finance-32.json` has no `required` input alternatives (`required: ['ok','code']` belongs to the output schema), so a provider-driven agent can legitimately send a price without an offer. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **F-02 — a cap-exhausted result is indistinguishable from success.** The early return at `:1850-1870` uses code `OK` with zero values and omits `liabilityCents`/`standingHit`, so an agent auditing result codes cannot tell that its late job was consequence-free.
- No dry-run preview of the exact settled quote/cap interaction is surfaced in observation; the agent learns the outcome only after committing.

## How to fix

1. Return `NO_OFFER` unconditionally when `listedOffer === null` for custom work (keep `wageOnly` exempt) and delete the caller-price fallback.
2. Add a narrow input schema with `offerId` required and `rateCents`/`units` rejected, plus `REQUIRED_TOOL_ARGS` alternatives.
3. Include `liabilityCents`, `standingHit` and a `settlementKind` on every result path, and expose a dry-run quote in the `customHire` observation slice.

## Evidence

Source-verified: `finance.ts:1625-1631,1668-1733,1779-1790,1850-1870,1871-2014`; `input-schema-fallbacks.json` entry for `record_ancillary_income`; `docs/reference/tools/finance-32.json`; `registry.ts:240-252,337-355`. [[lat.md/tool-domains#Tool domains#Schema fallbacks]] No fixed-seed probe result is available (F-10).
