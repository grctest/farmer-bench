# Stage 4: Sale or payment resolution

This document audits the **sale or payment resolution** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Authority | `resolveCertificationSale` `certifications.ts:884-1048` — crop coverage, outlet match, record gate, seeded audit, fine | source-verified |
| Premium computation | `certificationPremiumPct:223-266` — best active rate, `requireRecords` option at `:252-257` | source-verified |
| Record-conditional premium | `:960-975` passes `requireRecords:true`; `:1006` `paidPct = fraudCaught ? 0 : premiumPct` | source-verified |
| All outlets | Six callers: `logistics.ts:1708`, `markets.ts:609`, `markets-tool-sell-spot.ts:336`, `markets-specialty.ts:1710`, `livestock/registry-livestock-sales.ts:716`, `market-channels.ts:916` | source-verified |
| Outlet match | `certificationOutletMatches:433-440` — string must equal definition id; only `local_csa` declares a channel (`markets.json:145`) | source-verified |
| Caller forgery | No caller premium argument; price is derived from catalog percentage and persisted acres (`certifications.ts:922-930`) | source-verified |

## Gate assessment

Exposed/effective: all six sale outlets call the same authority; premium requires complete records and no caught fraud; caller cannot inject a premium. Settled once through each sale's own price/ledger path. No source-verified gap in this stage.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Authority | `resolveCertificationSale` | source-verified |
| Premium computation | `certificationPremiumPct:223-266` | source-verified |
| Record-conditional premium | `:960-975` | source-verified |
| All outlets | `logistics.ts:1708` | source-verified |
| Outlet match | `certificationOutletMatches:433-440` | source-verified |
| Caller forgery | `certifications.ts:922-930` | source-verified |

## Findings raised by this stage

None.
