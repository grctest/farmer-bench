# Verification — elevator buyer audit

## Method and limits

- Source-first: design docs (`lat.md/*.md` excluding `tests/**` and `.cache/**`, root `README.md`, `CHANGELOG.md`) were read first to form intent; current findings were then derived from `src/` before consulting prior audits. Prior audit folders were opened only to preserve finding IDs and suggested probes.
- No `bun test`, no full check chain, no live provider, and **no dispatcher probe** was run. The prompt's optional fixed-seed public-dispatcher probe was not authorised, so every runtime question is labelled **not re-probed**. No runtime success is claimed.
- Fixed frame: seed 1 declared (not executed), `standard` ruleset, `scenario.ts#createScenarioState` opening, 365-day / 1460-tick horizon.
- No source, test, catalog, config or `lat.md/` file was modified by this audit. Output is confined to `entity-readiness/workers/elevator-buyer/`.
- Lat tooling was unavailable in this sandbox: `lat search` returned no results (no LLM key), `lat locate` returned no sections for a known heading, and `lat check` returned a bare failure with no diagnostic output. Direct reads of `lat.md/*.md` were used instead. Because no `lat.md/` content was changed, this tool failure is unrelated to the deliverables.

## Claim-by-claim verification

| Claim | Evidence class | Verified from |
|---|---|---|
| `COUNTERPARTY.elevator='elevator'` pre-seeded and readable by `get_reputation` | source-verified | `reputation.ts:18-28,258-266`; `scenario.ts:525-528`; `community.ts:95-135` |
| `spot_elevator` "Local elevator spot" is in the catalog; no named buyer person ID anywhere in catalogs | source-verified | `catalog/data/markets/markets.json:5-30`; catalog-wide search for buyer entities |
| `get_elevator_slots` is provider-visible with a live handler (not a placeholder) | source-verified | `foundation.ts:155-161,624-643,820-827,870-882`; `registry.ts:520-522` |
| `neg-buyer-standard` publishes 4 rounds / 1.5% / 1% / 20% / 10% / 5 days | source-verified (catalog committed artifact) | `catalog/data/negotiation/profiles.json:20-33` |
| Buyer negotiation defaults to `counterpartyId:'buyer'`; relationship weight unused by engine | source-verified | `advanced-systems.ts:346-348`; `negotiation.ts:104-108,138-142` |
| Standing bounded 0..100, ±5% price / ±10% terms, miss penalty 8¢/bu, blacklist refusal | source-verified | `reputation.ts:38-40,51-69`; `buyer-standing.ts:34,42-91` |
| Booking capacity 5,000 bu/day and 10h×500bu/h throughput; NPC 40% pre-book; slots rebuilt daily | source-verified | `logistics.ts:86,444-456,888-913`; `elevator.ts:39-41,431-468`; `competitor-arena.ts:21-23,88-112,179` |
| Handling fee 3¢/bu posts on haul completion; duplicate constant in `logistics.ts` is unused | source-verified | `crop-haul.ts:13,39-50`; `logistics.ts:89` |
| Grade/shrink/dockage/inspection helpers are live in settlement | source-verified | `elevator.ts:175-256,304-344,629-687,702-719`; `logistics.ts:1081-1295` |
| Severe-moisture rejection exists in `sell_spot` but not in `settle_elevator` | source-verified | `markets-tool-sell-spot.ts:304-327`; `logistics.ts:936-1494` |
| Settlement ticket is reported only in `data`; no reconciliation or replay guard | source-verified | `logistics.ts:1378-1381,1490-1491`; `elevator.ts:958-967` (zero callers) |
| Caller price/basis/premium ignored; ignored args echoed | source-verified | `logistics.ts:1038-1041,1437-1442`; `advanced-systems.ts:349-358` |
| Cash/inventory/receivables enter NAV; ledger balanced at ticks | source-verified | `scoring.ts:447-524,813`; `ledger.ts:132`; `invariants.ts:89`; `tick.ts:80-106` |
| Observation uses raw elevator score; no elevator-sale opportunity; no dockage fields | source-verified | `observe-views.ts:343-345,352-407`; `profit-opportunities.ts:309` |
| Baseline profit is seed-dependent, not an entity-level proof | committed-artifact | `README.md:3`; `CHANGELOG.md:5,7,9`; `docs/reference/scripted-year-baseline.json` |
| Prior audit IDs and probe suggestions | historical | `agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer`, `agent-readiness-v6/elevator-matrix-farmer` |
| Dispatcher actually succeeds end to end on a fixed seed | not re-probed | No authorized probe; explicitly **not claimed** |

## Trace-integrity checks performed

1. **Exposed:** `TOOL_REGISTRY` (`registry.ts:380-429`) assembles domain arrays; `TOOL_BY_NAME` (`:432-441`) throws on duplicates. Each elevator tool name was searched and has exactly one source registration. `providerVisibleTools` (`:520`) excludes only `placeholder === true`; the foundation "PLACEHOLDER_TOOLS" array does **not** set that flag, so `get_elevator_slots` is visible.
2. **Reachable:** `availableToolsForState` (`registry.ts:498-517`) applies phase and domain predicates; `dispatcher.ts:1106-1135` re-checks session availability; night is non-interactive (`dispatcher.ts:1014-1035`). No hidden caller-forged prerequisite for `schedule_delivery`/`settle_elevator` beyond banked grain, cash, lien release and standing.
3. **Executed:** `findTool` (`dispatcher.ts:937`) resolves the real handler; validation (`:1169`, `tool-validation.ts:39-71`), alias normalization (`:1387`, `registry-types.ts:206-290`) and content-addressed idempotency (`:774-842`) precede `tool.invoke` (`:1385`). No shadow registrations were found.
4. **Effective:** Engine mutations read state-derived price/grade/standing, not caller labels. Two gate gaps remain (EB-01, EB-04); slot contention is only in quote math (EB-05).
5. **Observable:** Slots, standing, grade, moisture, mycotoxin, deadlines and enabling tools are published (`observe-views.ts`, `observe-alerts.ts`, `get_negotiation_status`); ticket receipts, dockage and blended standing are not fully published (EB-02, EB-06).
6. **Settled:** `postLedgerEntry` (`ledger.ts:132`), `sellSpotLot` (`markets.ts:654-777`), `scoreFarmRun` (`scoring.ts:813`) and `runTick`→`assertStateInvariants` (`tick.ts:80-106`, `invariants.ts:89`) were traced. Cash posts once per sale; ticket-level dedup is absent.
7. **Repeatable:** Guard codes (`SLOT_FULL`, `SLOT_REQUIRED`, `NOT_AT_ELEVATOR`, `DELIVERY_DEFERRED`, `BUYER_SUSPENDED`, `ELEVATOR_REJECTED`, `ELEVATOR_REJECTED` at spot, `PREVIEW_ONLY`) were located at their handlers and return unchanged state. Repeated-seed viability was **not** executed.

## Known evidence limitations

- Source-only arithmetic can prove gate absence (EB-01, EB-04) and missing wiring (EB-02, EB-08, EB-09) but **cannot** prove that a dispatcher run succeeds, that a ticket actually posts cash, or that the elevator buyer is profitable on seed 1.
- Committed artifacts disagree about profit figures across dated snapshots (root `README.md:3` quotes −2,103,118 / −2,968,792 / +431,722c for seeds 1–3; `lat.md/agent-readiness.md:83` quotes seed 3 +1,315,119c). These are historical snapshots, not evidence for current behavior; no profitability claim is made here.
- The scenario's persona treats buyer staff strictly as working capacity; the absent home-life/family/housing model is **not** reported as a gap, per prompt §5. The missing named buyer ID **is** reported (EB-03) because prompt §3 stage 1 requires it.

## Bottom line

Technical support: **partially supported**. Economic viability: **not verifiable** from source alone. Overall: **Partially functional**.
