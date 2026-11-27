# Verification — fuel tank / well water system

## Method

1. Read the full prompt, then all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not consulted for status.
2. Formed findings from current `src/` first. Prior readiness docs were used only as background context, never to establish current status.
3. Traced `TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeTool` (`runner/dispatcher.ts:798`, handler call at `:1385-1389`) → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
4. Searched for callers of every named helper, checked duplicate registrations, schema parity, caller-controlled economics, units/integer quantities, ID uniqueness, phase/horizon and tick persistence.
5. **No dispatcher probe, no `bun test`, no full check chain, no live provider.** No source/test/catalog/config/`lat.md/` file was modified. Sibling audit folders were not touched.

## Persona and evidence boundary

- Seed `farmer-bench-audit-ftw-37` (fixed, chosen for this audit), ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.
- **Runtime behavior: NOT re-probed.** Every claim below is labelled `source-verified`, `committed-artifact`, `historical`, or (none here) `runtime-probed`.
- Source-derived arithmetic is used only to establish defects/impossibilities (e.g. day-365 delivery due year 2), never to claim a successful tool run or profitable season.

## Label ledger

| Label | Used for | Examples |
|---|---|---|
| `source-verified` | Current `src/` reading and source arithmetic | all handler/invariant/registry traces in stages 1–12 |
| `committed-artifact` | Dated committed data/reference files | `catalog/data/products/fuel.json` 118¢/L; `STRUCTURES` literals; `docs/reference/scripted-year-baseline.json` |
| `historical` | Prior audit/reference claims not re-probed | `lat.md/agent-readiness.md:113` 1460-tick probe; seed-3 profitability prose in `README.md:3-5` |
| `runtime-probed` | Authorized dispatcher probe | **none — no authorization, no probes** |

## Seven-gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable+recoverable | Settled+durable | Repeatable+economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | pass | partial (no acquire) | pass | pass | partial | **fail** (`FTW-06`) | partial |
| 2 Capability | pass | pass | pass | **fail** (`FTW-11`) | **fail** (`FTW-01`) | pass | partial |
| 3 Best/worst | pass | pass | pass | pass | **fail** (`FTW-01`) | pass | partial |
| 4 Settings | pass | pass | pass | **fail** (`FTW-02`, `FTW-05`) | partial | pass | partial |
| 5 Operation/capacity | pass | pass | pass | partial | pass | pass | **fail** (`FTW-12`) |
| 6 Wear/breakdown | pass | pass | pass | **fail** (`FTW-03`) | pass | partial | partial |
| 7 Repair | pass | pass | pass | **fail** (`FTW-02`, `FTW-09`) | pass | pass | partial |
| 8 Winter/storm/flood | pass | pass | pass | **fail** (`FTW-04`, `FTW-07`, `FTW-13`) | pass | pass | partial |
| 9 Crop/livestock/storage | pass | pass | pass | **fail** (`FTW-03`, `FTW-04`) | pass | pass | partial |
| 10 Resale/NAV | pass | pass | pass | partial | pass | **fail** (`FTW-06`) | partial |
| 11 Failure/recovery | pass | pass | pass | partial | pass | pass | partial |
| 12 Profit/invariants | pass | pass | pass | partial | partial | pass | **fail** (`FTW-12`, `FTW-16`) |

## Specific verification checks

| Check | Result | Evidence |
|---|---|---|
| Exactly one registration per stage tool | pass | single `name:` matches for `refuel`, `repair_structure`, `sell_structure`, `manage_water_ops`, `protect_flood_assets` |
| Provider visibility (no shadow/placeholder) | pass | `providerVisibleTools` filters only `placeholder===true`; none of these tools are placeholders |
| Schema admits handler arguments | partial | `refuel` litres/source/grade pass; `waterAction`/`nitratePpm`/`salinityPpt` absent (`FTW-10`); `tMinC` expressible and caller-controlled |
| Rollback on rejection | pass | handlers return original `state` on validation/cash/capacity failures (`machinery-logistics.ts:195-205,251-256,347-356`; `machinery-repair.ts:313-345`) |
| Duplicate registration / duplicate ids | pass | `uniqueNoticeId` for delivery ids; `DUPLICATE_ID` guard in structure builder (`operations.ts:412-414`); id-uniqueness invariant (`invariants.ts:803`) |
| Caller-controlled economics | **fail** | `FTW-02` (water price/fill/thaw), `FTW-08` (transport) |
| Units / integers | partial | refuel litres safe integer; burn 2-decimal (`FTW-15`) |
| Phase / horizon | partial | M/A/E tools correct; day-365 next-morning outside horizon (`FTW-12`) |
| Tick persistence | pass | `FarmState` seams; `assertStateInvariants` on tick and snapshot read; `postLedgerEntry` balanced |
| Live caller for every helper | **fail** | `waterSystemStatus` absent; `checkStockWater` advisory-only; machine resale helpers not on structure sale path |
| Source-only economic claim | not made | economic verdict is **Not verifiable** |

## Final verdict

- **Overall: Partially functional.**
- **Technical support: Partial** — the majority of tool → handler → engine → ledger paths are live and balanced, but several advertised utility seams are phantom (`FTW-01`, `FTW-03`), advisory-only (`FTW-13`), or decoupled from the named asset (`FTW-11`).
- **Economic viability: Not verifiable** — no authorized fixed-seed 365-day dispatcher probe; source additionally shows caller-controlled value paths (`FTW-02`) and a proxy-only fuel-tier counterfactual (`FTW-16`).

Finding counts: Critical 1 (`FTW-02`), High 7 (`FTW-01`, `FTW-03`–`FTW-07`, `FTW-11`), Medium 6 (`FTW-08`–`FTW-10`, `FTW-12`–`FTW-14`), Low 2 (`FTW-15`, `FTW-16`).

## Knowledge-graph validation note

`lat check` was invoked twice as required by the repo checklist and returned "Check failed" with no diagnostic output. The `lat` CLI is not installed in this offline workspace (`lat` not on PATH, no `node_modules/lat.md`, no local bin), and network access is out of scope, so the validator could not be run to completion. No file under `lat.md/` was created or modified by this audit, and the deliverables live only in `entity-readiness/equipment/fuel-tank-and-water-system/`, so no new graph section, backlink or code reference was introduced.
