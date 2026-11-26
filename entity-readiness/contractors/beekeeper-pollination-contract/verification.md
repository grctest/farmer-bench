# Verification — beekeeper pollination contract

Method: source-first audit of current `src/` with `lat locate`/direct reads of the required current `lat.md/*.md` map (no `plans/`/`deferred/` status), root `README.md`, `CHANGELOG.md`. Prior audits were consulted **only after** source findings, solely to preserve IDs/probes; their status claims are `historical` and were not adopted (e.g. the older `pollination-contract-timing-farmer` audit describes a `nextPollinationOffer` and non-bloom-gated settlement that no longer exist in current source — those F-01/F-02 claims are fixed and are not carried forward).

**No dispatcher probe was run** (not authorized); no `bun test`, no full check chain, no live provider. Every material claim below is **source-verified**; runtime behavior is **not re-probed**. No committed artifact is treated as proof of today's runtime.

## Gate verification (§3 seven gates)

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | PASS | One `manage_bees` registration (`apiary.ts:45`), duplicate guard `registry.ts:431-441`; provider-visible (`registry.ts:520-522`); generated + validation schema admit `offerId`/`hiveCount`/`fieldId`/`cropId`/`action` (`input-schema-fallbacks.ts:462-463`, JSON `raw.all`, `registry.ts:315-324`); no placeholder/shadow. |
| Reachable | PASS (happy path) | `apiary.ts:41-53` phase `M/A/E`, no `available`/`prerequisite`; no hidden state beyond living colonies + catalog (`registry-apiary-contracts.ts:199-283`); cannot forge identity/price (no caller args). BP-01/07 make some reachable offers unsafe/unsettling. |
| Executed | PASS | Dispatcher validates (`dispatcher.ts:1156-1179`), normalizes and invokes handler (`:1385-1389`); idempotent key (`:775-790`); synchronous state mutation; apiary system runs in standard set (`systems.ts:188`, `tick.ts:99-101`); Night settlement at `endPhase`. |
| Effective | **FAIL (partial)** | Contract state + seams mutate and settlement consumes persisted truth (`bees.ts:1216-1219,1322-1346`); but rented colonies are excluded from crop pollination (`agronomy.ts:656-661`), so the advertised yield effect is absent (BP-02), and fee direction is inverted (BP-03). |
| Observable & recoverable | PARTIAL | `inspect_contracts` and `offers` expose state; `predictedFloweringDay` observable; but no risk-string persistence (BP-04), no cancel (BP-05), no opportunity/proactive alert (BP-08), generic rejection codes. |
| Settled & durable | PARTIAL | One balanced ledger posting, cash/NAV updated once, integer-safe, persists across ticks (`bees.ts:1423-1441,1511-1518`, `ledger.ts:132-191`); but in-bloom accept crashes before settlement (BP-01) and pre-bloom calendar contracts never settle in-year (BP-07). |
| Repeatable & economical | **FAIL** | Second-year offers regenerate with new `yearIndex` and one-per-year holds (`registry-apiary-contracts.ts:126-129`); but no positive yield gain and fee is revenue (BP-02/03); in-bloom path faults; no runtime season evidence. |

## Trace completeness (per §4)

| Required leg | Resolved owner | Evidence class |
|---|---|---|
| `TOOL_REGISTRY` / `exportToolSchemas` / `providerVisibleTools` / `availableToolsForState` | `tools/registry.ts:380,586,520-522,498-517` | source-verified |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | `runner/tool-validation.ts:39`; `tools/registry-types.ts:276`; `runner/dispatcher.ts:798,1156-1179,1385-1389` | source-verified |
| Handler | `tools/livestock/apiary.ts:13-37`; `tools/livestock/registry-apiary-contracts.ts:185-326` | source-verified |
| Engine mutation | `engine/bees.ts:728-1522`; contract `263-285`; settlement `1312-1441` | source-verified |
| Scheduler / Night | `engine/systems.ts:188`; `engine/tick.ts:80-105`; `engine/facade.ts:305-324` | source-verified |
| Observation / alert | `engine/observe-views.ts:1075-1081,1831-1845`; `engine/bees.ts:618-725` | source-verified |
| Ledger / scoring | `engine/ledger.ts:132-211`; `engine/bees.ts:1423-1441`; `engine/scoring.ts:482-485,508` | source-verified |
| Invariants | `engine/state/invariants-livestock.ts:415-494`; `engine/state/invariants.ts:119` | source-verified |
| Pricing | `engine/calibrated-livestock.ts:283,293,328-334`; `tools/livestock/registry-apiary-contracts.ts:145-152` | source-verified |
| Quality fallout / buyer gate | `engine/apiary-quality.ts:813-843,859-876` | source-verified |
| Counterparty / standing | `engine/reputation.ts:18-28`; `engine/community.ts:337-369` | source-verified |
| Catalog | `catalog/data/apiary/apiary.json:8-15`; `catalog/data/community/neighbours.json:28-38` | source-verified |

Callers were checked for `pollinationFactor`, `effectiveHives`, `activePollinationContractColonyIds`, `requiredHivesPerAcre`, `settlementRisk`, `buyerChannelGate`, `COUNTERPARTY`, `assertApiaryContracts`, and `manageApiaryContracts` (grep across `src/`); unwired/advisory helpers are reported as such (BP-04/BP-08/BP-10), not as live loops.

## Verdicts (restated)

- Overall: **Partially functional**
- Technical support: **Partially functional** (happy path reachable and settles; in-bloom accept path corrupts state; no runtime confirmation)
- Economic: **Not functional** as a buyer-side pollination service (fee is cash revenue; no crop yield gain; source-verified)

## Limits

- No fixed-seed dispatcher probe was authorized, so no runtime success/failure is claimed (prompt §2/§6).
- Source arithmetic establishes the in-bloom invariant violation and the one-year settlement horizon defect, but cannot demonstrate a dispatcher path succeeding.
- Seed/ruleset/scenario/horizon recorded in `README.md`; no profitability inference from the committed reference baseline.
- Prior-audit content is `historical`; only IDs/probes were preserved, and only where the underlying current source still supports them (BP-09/BP-04 resemble older F-07/F-04 but were re-derived from current symbols).
