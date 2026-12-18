# Grass-fed (`grass_fed`) certification - entity readiness audit

- Prompt: `prompts/plan-prompt/certification-04-grass-fed.md`
- Target: the single `grass_fed` certification (Grass-Fed, a pasture-based livestock claim)
- Source tree audited: working tree at HEAD `4c62961e38f42ee96f835bfa86c49eb29e50672b` (2026-12-16), with uncommitted modifications present; every claim below is read from the current working tree, not from a prior report.
- Evidence basis: **source-first**. No test, check chain, dispatcher probe or live model provider was run. Nothing in this folder is **runtime-probed**.

## Fixed reasoning coordinates

Any seeded reasoning in this audit uses these recorded coordinates (no RNG draw was evaluated, because no runtime probe was authorized):

| Knob | Value |
|---|---|
| Seed (declared) | `grass-fed-audit-2026` |
| Ruleset | `realism_v1` (single mode; 1 m zones + grid, livestock detail `individual`) |
| Opening scenario | canonical `standard` opening: 40-acre starting lease field `F-001`, one layer herd `H-001` (60 head), 10,000,000 cents cash, clock year 0 day 1 morning tick 0 |
| Horizon | one 365-day season / 1,460 ticks, plus a year-2 boundary pass for durability and repeatability |

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the `grass_fed` certification is a real, catalog-backed, in-year-reachable status with a live audit, a sale-affecting 10% premium at livestock product and processor outlets, a persisted record ledger, a paid reinstatement path and NAV treatment. The end-to-end loop is wired, but it carries one reachable harness-fault path, an underpriced-fee/uncapped-premium asymmetry, a practice-blind record audit and a year-boundary suspension trap.
- **Economic result:** **positive bounded estimate, not established by a run.** Source arithmetic says the 10% livestock premium (e.g. roughly 77,000-118,000 cents per dairy cow-lactation, 14,000 cents per cull cow) is far larger than the per-acre fee (1,200 cents per enrolled acre, 1 cent at the minimum accepted acreage), but no fixed-seed run was executed and no committed reference-year artifact proves entity profitability.

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and catalog | `stage-01-identity-catalog.md` | Fully functional |
| 2 | Enrolment and eligibility | `stage-02-enrolment-eligibility.md` | Partially functional |
| 3 | Record and practice duties | `stage-03-record-practice-duties.md` | Partially functional |
| 4 | Sale or payment resolution | `stage-04-sale-resolution.md` | Partially functional |
| 5 | Live path versus advisory | `stage-05-live-vs-advisory.md` | Fully functional (one Medium inconsistency) |
| 6 | Observation and alerts | `stage-06-observation-alerts.md` | Partially functional |
| 7 | Failure modes and recovery | `stage-07-failure-modes.md` | Partially functional |
| 8 | Profit, invariants and repeatability | `stage-08-profit-invariants.md` | Partially functional |

## Findings

See `findings-and-fixes.md`. Counts: **1 Critical, 3 High, 9 Medium, 8 Low** (21 total, including preserved open ids `CER-02`, `CER-07`, `CER-13`).

The three most important:

1. `GFA-01` (Critical) - a valid `apply_certification` call with sub-cent acreage rounds the fee to 0, reaches `postLedgerEntry`, and throws a `TypeError` that is classified `HARNESS_ERROR`, making the attempt non-rankable.
2. `GFA-02` (High) - the fee is priced from caller-chosen acres while the livestock premium is deliberately not acreage-prorated, so 0.001 enrolled acre (1 cent) buys the full uncapped 10% premium.
3. `GFA-03` (High) - certification records are corroborated by any completed field/herd operation of any `kind` and any species; the audit never checks that the work backing a grass-fed record is grazing.

## Evidence labels

| Label | Meaning in this folder |
|---|---|
| **source-verified** | Read directly in the current working-tree source (including catalog JSON and its typed consumers) |
| **committed-artifact** | Read from a committed document/artifact (`lat.md/*`, `CHANGELOG.md`, `README.md`, committed tests) |
| **runtime-probed** | None - no dispatcher, test or provider call was made |
| **historical** | A prior report or changelog statement, used only for id continuity or context, never for current status |

Source-derived arithmetic can prove an impossibility or a bound, but it cannot prove that a dispatcher path succeeds. Where this audit says a path "works", it means the source wires it, not that it was executed.

## Coverage of the design-doc set

All non-test Markdown files directly under `lat.md/` were enumerated. The certification-, livestock-, finance-, tool- and state-relevant documents were read in full (`compliance-trade`, `information-programs`, `marketing-channels`, `events-markets`, `finance-night`, `finance`, `scoring`, `tool-catalog`, `tool-domains`, `tools`, `tool-plumbing`, `simulation`, `state-model`, `state-seams`, `invariants`, `architecture`, `catalog`, `catalog-loaders`, `catalog-domains`, `livestock`, `livestock-systems`, `land-water`, `scheduler`, `design-decisions`, `error-model`, `engine-support`, `enterprise-economics`, `season-workflows`, `glossary`, `core-primitives`, `api-barrels`, `persistence`, `provenance-integrity`, `validity`, `precision-agronomy`, `crop-operations`, `crops`, `nutrient-herd-detail`). The remaining documents (UI/desk docs, spatial internals, provider internals, persistence formats, testing, web client) were screened by content search for `certification`/`grass` and contained no additional grass-fed authority; see `verification.md`.
