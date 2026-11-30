# Findings and fixes — Milltown Food Bank (renewed analysis, 2026-11-30 current-source trace)

Scope: only Milltown Food Bank. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 4 prior finding(s) resolved since the prior audit; 1 finding(s) remain open.

## Open findings

### NB-03 — Low — Low — (Low) — NAV prices neighbour standing but donated points are undisclosed

`engine/scoring.ts:399-422` prices neighbour standing via `STANDING_CENTS_PER_POINT` (`:259`) net of `foodBank.donationStandingPoints` (`:410-418`), but `get_community`'s description says "Relationships are not assets and do not affect NAV" (`tools/registry/community.ts:362`) and `communityReport` (`engine/community.ts:382-428`) reports standing/band/distance/direction without a priced-vs-donated split.

- **Fix:** in `src/farmbench/engine/community.ts#communityReport` and `tools/registry/community.ts:362`, publish `pricedStanding`/`donatedPoints` per neighbour beside the band and correct the NAV description.
- **Positive regression:** a neighbour raised by two sales shows higher priced standing and a higher NAV standing line.
- **Negative regression:** a donation-only gain shows the same band but a flat NAV standing line, with donated points disclosed.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| FB-01 | food bank was a cash sale outlet | `TRADE_COUNTERPARTY_KINDS` excludes `food_bank`/`coop` (`community.ts:93-96`); the allowlist is enforced at `tools/registry/community.ts:803-810`, so the food bank is donation-only | source-verified |
| FB-02 | cash donations bypass published intake capacity | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` with `remainingUnits` at `tools/registry/community.ts:288-290,1431` and `FOOD_BANK_INTAKE_PHASES` at `:247`; cash intake is priced by `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` (`:105`) | source-verified |
| FB-03 | donation authority defaulted to owner when `actingAs` omitted | explicit `actingAs` is required at `tools/registry/community.ts:234-244`, returning `NO_AUTHORITY` with `enablingTool: delegate_work_order` | source-verified |
| NB-01 | generic trade accepts non-commercial neighbour kinds | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds` | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| NB-03 | Low | OPEN — Low — (Low) — NAV prices neighbour standing but donated points are undisclosed |
| FB-01 | — | RESOLVED in current source (see above) |
| FB-02 | — | RESOLVED in current source (see above) |
| FB-03 | — | RESOLVED in current source (see above) |
| NB-01 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

