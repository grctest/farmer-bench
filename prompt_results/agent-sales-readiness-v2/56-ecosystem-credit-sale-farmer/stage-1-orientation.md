# Stage 1 - Orientation

- Status: **partial**. Enrolled records are visible; the programs, prices, contract terms and evidence status an agent needs *before* enrolling are not.
- Evidence: source-verified; no dispatcher probe.

## What works

- `get_ecosystem_markets` is a registered, read-only, `*`-phase tool (`src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool`, lines 307-350; assembled through `advancedSystemsToolEntries` in `src/farmbench/tools/registry.ts`). It returns each record plus `navCents` from `ecosystemNavCents` and `pendingClawbackCents` from `ecosystemPendingClawbackCents`, and totals both.
- The sales observation carries an `ecosystem` slice: record id, programId, status, creditsIssued and `enablingTool: settle_ecosystem_credits` (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, lines 1803-1821).
- `namedDeadlines` pushes an `ecosystem_contract_end` deadline from the persisted `endsYearIndex`/`endsDay` with `settle_ecosystem_credits` as the enabling tool (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`, lines 1026-1043).
- The `sell_ecosystem_credits` profit opportunity is wired to `settle_ecosystem_credits` and appears once a verified record with credits exists (`src/farmbench/engine/profit-opportunities.ts`, lines 360-363 and 646-650), and it is in the persona-critical protected set (`src/farmbench/engine/observe.ts`, lines 133-147).

## What is broken or missing for an AI agent

1. **No program catalog is readable anywhere.** `get_ecosystem_markets` returns records only, never the available programs (`ecosystemTool` lines 319-346). `buildObservation` has no program list either. The only place program ids, practices, eligible crops, contract years, credit prices, registry fees, measurement kinds and permanence exist is the catalog file `src/farmbench/catalog/data/ecosystem-markets/programs.json`. An `UNKNOWN_PROGRAM` rejection echoes only the attempted id (`advanced-systems.ts` line 2058), so an agent cannot discover `eco-carbon-cover`, `eco-water-quality` or `eco-biodiversity` from the tool surface at all.
2. **Declared payment-term fields are never populated.** The observation type declares per-record `settlementQuoteCents` and `evidenceLogged` (`src/farmbench/engine/observe.ts`, lines 2402-2416), but the projection maps only id/programId/status/creditsIssued/enablingTool (`observe-views.ts`, lines 1805-1813). The agent sees neither the quote nor how much evidence is on file.
3. **The ecosystem slice can be pruned from the observation entirely.** The whole sales projection is capped at `SALES_SLICE_CHAR_BUDGET = 900` characters and pruned in `SALES_SLICE_PRUNE_ORDER`, where `ecosystem` is 12th of 18 (`src/farmbench/engine/observe-views-slices.ts`, lines 48-69, applied by `boundSalesSlices` lines 82-92). On a mid-season farm with marketing, contracts, elevator and buyer-term slices present, the ecosystem rows are deleted before the agent sees them; `get_ecosystem_markets` is the only reliable read.
4. **The advanced-systems ecosystem tools can fall past the text-prompt 200-name slice.** `MAX_PROMPT_TOOL_NAMES = 200` (`src/farmbench/providers/prompt.ts`, line 217) and `visibleToolNames` (lines 321-371) prioritises alert/deadline/notice enabling tools, `EXPANSION_TOOL_NAMES` and `INFORMATION_DOMAIN_TOOL_NAMES`. `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits` and `settle_ecosystem_credits` sit at registry indices 432-450 (probe: `TOOL_REGISTRY` length 517; `bun -e` import, no simulation), and none is in a priority set, so they survive only if the tail budget reaches them. Native schemas remain complete, but a text-only caller may not see them. `enroll_ecosystem_market_season` and `cancel_ecosystem_enrollment` sit at indices 98/101, much safer but still unprotected.
5. **The contract-end deadline is horizon-unfiltered.** Unlike other named deadlines gated by `NAMED_DEADLINE_HORIZON_DAYS` (60), the ecosystem deadline is pushed unconditionally (`namedDeadlines` lines 1026-1043), so a deadline one year away is shown from day 1 with `daysUntil` up to 365.

## Fix

- Extend `get_ecosystem_markets` (or add a `get_ecosystem_programs` read) with the catalog program rows: id, kind, practice, eligible crop ids, contract years, credit unit and price, registry fee per acre, measurement/evidence kind and permanence years. For each record add `nextAction` (`file_log_entry`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`) derived from status.
- Populate `settlementQuoteCents` and `evidenceLogged` in `buildSalesObservationSlices`, or delete the declaration so the published type cannot promise unproduced data.
- Raise `SALES_SLICE_CHAR_BUDGET` or move `ecosystem` ahead of the generic slices in the prune order while a record is active.
- Add the ecosystem tool names to the priority set in `visibleToolNames` whenever `state.ecosystemMarkets.records` is non-empty.
