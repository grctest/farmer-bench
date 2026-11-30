# Stage 1 — Feedstock gate (`buildDigester`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One tool `build_digester` in `diversificationToolEntries` (`tools/registry/diversification.ts:92`, handler around `:369`); unique registry name. |
| Reachable | PASS | Phase `M/A/E`, non-placeholder; calls `buildDigester(state, state.clock)` (`:369`). |
| Executed | PASS | `buildDigester` (`engine/diversified-enterprises.ts:908-996`) sums herd head (`:912`), refuses below `DIGESTER_MIN_HEAD=100` with `SCALE_NOT_MET` + `enablingTool: 'buy_livestock'` (`:913-924`), checks power (`:925-935`), refuses a second digester with `ALREADY_BUILT` (`:937-939`), checks cash (`:940-951`), and posts balanced `equipment`/`cash` (`:952-955`). |
| Effective | PASS | Writes `DIGESTER-<year>-1`, installed year/day, capital and annual revenue (`:956-962`), adds a structure with resale value `capital × DIVERSIFIED_RESALE_SHARE=0.6` (`:973-983`), and stores the digester on `extendedSystems.diversified` (`:984-987`). |
| Observable | PASS | `get_enterprise_status` publishes the herd gate, required head, shortfall and flat-revenue flag (`diversification.ts:582-585`). |
| Settled | PASS | Capital posts once; no duplicate id by source. |
| Repeatable | NOT PROBED | A second season cannot build a second digester (`ALREADY_BUILT`), but annual settlement repeats (stage 2). |

Runtime **not re-probed**; no claim that a fixed-seed run had ≥100 head and 2,000,000¢ cash.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **feedstock gate**, the current source is partially functional: `engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG/#applyDigestate`, `engine/waste-system.ts#pollutionRiderPremiumCents`, `engine/market-system.ts#byproductSaleGate`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
