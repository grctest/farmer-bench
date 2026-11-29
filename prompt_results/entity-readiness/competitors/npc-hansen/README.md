# Audit index — NPC `npc-hansen` (shared market-arena entity)

Verdict: **Partially functional**. Technical support: Arena creation, tick system, public rows and elevator queue consumption are live; scoring lever, full-arena occupancy and runner pressure helpers are not. Economic result: Elevator queue cost is real; the advertised farm-NAV capacity lever is dead. No seed-1 or reference profitability claim is made. Source-only re-run against current `src/farmbench` and `lat.md`; no runtime probe.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Stages

- [Stage 1: Catalog identity — npc-hansen](stage-1.md)
- [Stage 2: Seeded opening and live tick](stage-2.md)
- [Stage 3: Public view versus real elevator slots](stage-3.md)
- [Stage 4: Scoring effect and arena pressure](stage-4.md)
- [Stage 5: Reachability, disclosure and refusal](stage-5.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Finding summary

| ID | Severity | Title |
| --- | --- | --- |
| NH-01 | High | Advertised farm-NAV scoring lever is dead |
| NH-02 | Medium | Elevator occupancy is single-owner (first catalog row only) |
| NH-03 | High | Runner shared-capacity/basis helpers have no live player caller |
| NH-04 | Low | Named advance helper is a validity wrapper, not the production tick |
| NH-05 | Low | `get_competitors` is a pure read; it cannot refuse a full queue |

## Now-fixed items (resolved, not current findings)

- **Arena creation on run open is live** — `facade.ts:164-172` calls `createCompetitorArenaState` whenever `catalog.competitors` is defined (previously reported missing). Evidence: `source-verified`.
- **Canonical tick wiring is live** — `facade.ts:288-291`, `dispatcher.ts:459-463`, `systems.ts:211-212`, `tick.ts:39` install `createCompetitorSystem` as the `competitors` system. Evidence: `source-verified`.
- **Competitor tools exposed** — `get_competitors` is in `advancedSystemsToolEntries:2084`; `get_shared_market` spreads the same `competitorArenaSummary` discriminator. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
