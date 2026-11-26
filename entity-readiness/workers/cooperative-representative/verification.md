# Verification — cooperative representative

## Evidence-class ledger

| Class | Used for | Not used for |
|---|---|---|
| **source-verified** | Every finding, gate result and trace in `stage-01`…`stage-13`; current `src/` symbol bodies and callers | Claiming runtime success |
| **committed-artifact** | `README.md`, `CHANGELOG.md`, `lat.md/*.md` as design intent and current implementation map only | Establishing that today's source behaves identically |
| **runtime-probed** | None | All verdicts; no dispatcher probe was authorized or executed |
| **historical** | Prior audit folders and `plans/`/`deferred/` were not consulted for status | Any claim in this audit |

Persona recorded in every stage: **seed 1, ruleset `standard`, default opening state (no `extendedSystems.coop` until `join_coop`), 365-day / 1460-tick horizon**. No `bun test`, full check chain, or live provider was run.

## Gate coverage (§3)

| Gate | Co-op result |
|---|---|
| Exposed | Pass for identity and the co-op tools: one registry entry each (`registry.ts:380,434`), provider-visible (`:520`), exported schemas via fallback merge. Fail for `coop_contract` as a co-op-specific sale channel (OB-CR-06) and for the named `counterpartyKind` symbol (OB-CR-05). |
| Reachable | Pass for `join_coop` → `deliver_to_coop` → calls → failure via phase `M/A/E` and internal membership guards. Fail for standing-gated access/exclusion (OB-CR-05) and bounded co-op receiving capacity (OB-CR-07). |
| Executed | Pass for dispatcher validation/normalization/idempotency (`runner/dispatcher.ts#invokeTool`, `tool-validation.ts#validateToolArgs`, `registry-types.ts#normalizeToolArgKeys`) and handlers. Fail for engine-driven call/failure triggers (OB-CR-04, OB-CR-08) and co-op obligation settlement (OB-CR-03). |
| Effective | Pass for inventory consumption, cash posting and equity valuation. Fail for grade/moisture/residue truth (OB-CR-02), standing-derived terms (OB-CR-05), premium (OB-CR-06), and single-writer patronage (OB-CR-01). |
| Observable and recoverable | Partial: notices, `get_community`, `get_reputation`, `get_market_standing`, `get_coop_equity`, `coop_capital` lever. Missing co-op standing/next action in `Observation.coop` (OB-CR-09); no recovery tool for a defaulted call (OB-CR-04). |
| Settled and durable | Ledger entries balanced; year guards exist for patronage/failure. No co-op invariant in `assertStateInvariants`; double equity credit survives every tick (OB-CR-01). |
| Repeatable and economical | Structural year-boundary guards only. No fixed-seed terminal run executed; profitability not measured. |

## Trace completeness

Every stage document records: public tool/action + exact schema; registration/availability predicate; handler; engine mutation; scheduler/Night caller; persisted state and invariants; observation/alert; ledger/NAV settlement; exact source symbols with file:line; and evidence class. Helper/constant/notice-only seams are explicitly marked unwired (OB-CR-10) rather than counted as loops.

## Source-first order

Findings were derived from current `src/` (`catalog/community.ts`, `engine/coop.ts`, `engine/coop-system.ts`, `engine/community.ts`, `engine/reputation.ts`, `engine/negotiation.ts`, `engine/buyer-standing.ts`, `engine/market-system.ts`, `engine/finance/{lending-night,transfers-night,obligations-night}.ts`, `engine/observe.ts`, `engine/scoring.ts`, `engine/profit-opportunities.ts`, `tools/registry/{community,finance,logistics,market-channels,markets,markets-tool-sell-spot}.ts`, `tools/registry.ts`, `runner/{dispatcher,tool-validation}.ts`) before any prior audit was considered. No prior audit was used to establish status.

## Non-claims

- No claim that a dispatcher path succeeds, that a fixed-seed run reaches terminal state, or that the co-op relationship is profitable.
- No claim that published reference NAVs/profitability flags prove this stakeholder's economics.
- No modification to source, tests, catalogs, configuration or `lat.md/`.
- Sibling entity folders under `entity-readiness/workers/` were not touched.

## Bottom line

**Partially functional overall.** Technical support is partial; economic viability is not verifiable from a source-only audit and is additionally distorted by a proven double patronage credit (OB-CR-01).
