# Verification — neighbour-standing complaint farmer

## Method and constraints honoured

- **Source-first:** findings were derived from current `src/farmbench` and current `lat.md/` design docs before consulting any prior report. Prior reports were read only to recover historical finding IDs/probe ideas.
- **Docs read:** all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Implementation map treated as `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`. `plans/`, `deferred/` and test docs were not used to establish current status.
- **No tests / no probe:** no `bun test`, no check chain, no CI, no live model provider. The optional fixed-seed public-dispatcher probe was **skipped** (operator forbade it); runtime behaviour was **not re-probed**. Committed artifacts (tool manifests, reference JSON) are dated evidence and leads only.
- **No modifications:** only report Markdown under `prompt_results/agent-readiness-v6/neighbour-standing-complaint-farmer/` was written. Source, tests, catalogs, config and `lat.md/` were not modified.

## Persona recorded

Seed `'3'`; ruleset `realism_v1` (forced by `run-config.ts#resolveRunConfig`); default opening `buildStartingState` / config `standard` with the catalogue's 7 neighbours (food bank 3.1 km, beekeeper 0.6 km, water body 0.4 km, sensitive farm 1.2 km); horizon 365 days / 1,460 ticks. Seed-1 profitability and generic reference profitability were **not** assumed; no profitability claim is made.

## Stage verdict ledger

| Stage | Fully functional? | Gate failures | Open findings |
|---|---|---|---|
| 1 Risk | No | Exposed (partial) | NSC-14 |
| 2 Complaint | **Yes** | — | — |
| 3 Sale block | No | Effective (partial) | NSC-12 |
| 4 Donation | No | Executed (partial), Effective (partial) | NSC-12, NSC-13, NSC-16 |
| 5 Recovery | No | Effective, Repeatable/economical | NSC-11 |

Stage 2 (Complaint) is the only stage classified **fully functional** — all seven applicable gates pass. Stages 1, 3, 4 and 5 each fail at least one gate. All five stages have live callers and consequential state/NAV effects; the defects are a provider-schema exposure gap, a missing withdrawal probe, a scoring/report mismatch, and a standing-mint exploit — not dead seams.

## Named-helper caller audit (source-verified)

| Symbol (prompt §4) | Owner | Live callers found | Verdict |
|---|---|---|---|
| `driftComplaintRisk` | `community.ts:981` | `community.ts:1081,1115`; `crop-interventions.ts:397`; `observe-views.ts:3722`; `registry/community.ts:1935`; `registry/field-work.ts:393` | live |
| `recordNeighbourComplaint` | `community.ts:788` | `community.ts:1126,1402,1556,1676,1712`; `crop-interventions.ts` via drift chain; `bees.ts:1970`; `livestock-husbandry.ts:1712`; `registry/community.ts:1659` | live |
| `neighbourSaleBlock` | `community.ts:372` | `registry/community.ts:589` (`deliver_to_coop`), `:998` (`trade_with_neighbour`), `:1470` (`donate`) | live |
| `resolveDonationLot` | `community.ts:303` | `registry/community.ts:1419` (`donate`) | live |
| `communityToolEntries` | `registry/community.ts:419` | spread into `registry.ts` ordered tools (line 202) → `TOOL_REGISTRY` (844) → `providerVisibleTools`/`availableToolsForState`/`exportToolSchemas` | live |
| `market-system.ts` | — | `createMarketSystem` Night composer; `buyerStandingBlock` at 1572 | live |
| `scoring.ts#computeNav` | `scoring.ts` | `scoreFarmRun` holding/forced bases; `environmentalQualityBreakdown` standing/donation bucket (569-653) | live |
| `neighbourWithinDriftDistance`, `waterSetbackGate`, `SPRAY_DRIFT_RISK_TOLERANCE` | `community.ts:875,916,1033` | drift exposure (897/1154), `get_drift_risk` (1961), spray decision (1045) | live |

**Conclusion:** no named helper or constant is a dead seam. A helper/symbol without a live caller was not found in the audited loop. The prompt's "a helper, constant, state field or notice without a live caller is not an implemented loop" test is passed for all named symbols.

## Plumbing verification chain

`TOOL_REGISTRY` (`registry.ts:844`) ← `communityToolEntries` (`registry.ts:202`) → `isAgentAdmitted`/`providerVisibleTools` (`registry.ts:962-970`) → `exportToolSchemas` (`registry.ts:1157-1218`, uses generated `inputSchema` built at 844-884) → `availableToolsForState` (`registry.ts:1054-1088`) → dispatcher `invokeTool`/`invokeToolCore` (`dispatcher.ts:944,1084`) → `normalizeToolArgKeys` (`registry-types.ts:354`) + `validateToolArgs` (`tool-validation.ts:252`) → handler → engine mutation → `postLedgerEntry`/`sellSpotLot`/`commitDonation` → `assertStateInvariants` (`invariants.ts:191-195`) → `buildObservation`/`communityAlerts`/`get_community` → `computeNav`/`environmentalQualityBreakdown` → snapshot/reload (`invariants-standing-reload.ts`). Each link is source-verified as present for the five stages.

## Gate-by-gate roll-up

| Gate | Stages passing | Stages failing | Notes |
|---|---|---|---|
| Exposed | 2 Complaint, 3 Sale block, 4 Donation, 5 Recovery | 1 Risk (NSC-14) | All tools registered/admitted; `get_drift_risk` read-schema narrowing drops its advertised `bufferM`. |
| Reachable | 1–5 | — | Neighbours, cash/product lots, complaint notifications and mitigation tools all available. |
| Executed | 1,2,3,5 | 4 Donation (NSC-12) | Single-shot guards present; safety gate incomplete. |
| Effective | — | 3 (NSC-12), 4 (NSC-13), 5 (NSC-11) | State/NAV effects exist but are partially wrong. |
| Observable and recoverable | 1–5 | — | Complaint count, band, enabling tools and remediation disclosed; see NSC-13 for score/observation mismatch. |
| Settled and durable | 1–5 | — | Night reset, persisted standing/donations, snapshot reload invariant. |
| Repeatable and economical | 1,2,3,4 | 5 (NSC-11) | Duplicate donations/refunds blocked; standing mint not blocked. |

## Evidence-class accounting

- **source-verified:** every claim in the five stage docs and all six findings (symbols, line numbers, arithmetic over published constants, caller graphs).
- **committed-artifact:** `docs/reference/tools/community*.json` tool manifests (used to *corroborate* schema-key absence, not to prove current behaviour); prose profit/reference baselines were treated as dated leads only.
- **historical:** prior v2 nuisance-complaint / wind-drift / donation-laundering findings (NF-2, NF-4, F-26-01) and the prompt's notes on prior NSC-01 / F112-01..03 — used only to choose probes and to populate "Resolved since prior audit".
- **runtime-probed:** none. No dispatcher probe, no test run, no provider call.

## Scope guardrails observed

- Focused on agentic farming operations and system functionality (spray drift, complaints, standing, donation, neighbour trade, shared equipment registration, observation, settlement, invariants).
- Farmer home life and post-death succession planning: not audited.
- Unrelated tech trees were not audited except where this strategy depends on them (label/ buffer gates, food-safety shared gate, NAV standing bucket, phase/Night wiring).
- Hired labour and contractors were treated as capacity inputs, not management simulations.

## Limitations

- Without a dispatcher probe, claims about *what a provider call actually returns on seed 3* are explicitly not made. Static schema derivation shows `bufferM`, `kind` and `magnitude` are absent from the generated provider `inputSchema`; a runtime confirmation would be a follow-up, not part of this audit.
- Arithmetic impossibility/mint proofs (NSC-11, NSC-13) are source-derived from published constants and current code paths, not observed outcomes.
- Committed JSON manifests may predate the current schema-narrowing code; they corroborate but do not establish current status.
- No source, test, catalog, config or `lat.md/` file was changed by this audit.
