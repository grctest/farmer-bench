# Verification — landlord Hansen (named lessor)

## What was done

- Read the full prompt (`plan-prompt/workers-19-landlord-hansen.md`) and direct reads of the non-test `lat.md/*.md` set plus root `README.md` and `CHANGELOG.md`, treating `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current map; `plans/` and `deferred/` were not used for status.
- Formed all findings from current source first; no prior readiness report established a current fact.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, and grepped every cited symbol and tool name for a live caller.
- Verified every named tool has exactly one registry `name:` literal; absent symbols are reported as findings rather than silently corrected.

## What was NOT done (authorization boundary)

- **No dispatcher probe and no runtime test.** Runtime behaviour is **not re-probed**. No `bun test`, no full check chain, no live model provider.
- No edits to `src/`, `tests/`, catalogs, config, `lat.md/` or `plan-prompt/`; all writes are inside `entity-readiness/workers/landlord-hansen/`.
- No claim of runtime success. Any profitability statement is withheld.

## Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | Catalog rows, registry entries/schemas/phase declarations, availability predicate, handler bodies, engine mutations, Night callers, observation fields, ledger/scoring reads, invariants, source-derived multiplier arithmetic and absence of callers. |
| `committed-artifact` | README/CHANGELOG statements on 365-day horizon, reference-year baselines and prior remediation history — dated evidence, not proof of today's runtime. |
| `historical` | Prior audit IDs/notes were not used to establish status; no load-bearing historical claim. |
| `runtime-probed` | **None.** |

## Persona and horizon

Fixed lens: **seed 1 / ruleset `standard` / default opening scenario / horizon 365 days (1 crop year)**. Source-derived arithmetic can show a dead helper, an unpriced bucket or a schema mismatch, but cannot prove a dispatcher path succeeds or that one seed is profitable.

## Gate summary (8 stages)

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/catalog | pass | pass | pass (seed read) | pass | pass | pass | not probed |
| 2 Discovery/interaction | pass | pass | pass | pass (handler state writes) | pass | pass | not probed |
| 3 Standing/effect | pass | partial (alias gaps CF-03) | pass | partial (see entity findings) | partial (CF-02/CF-04) | partial | not probed |
| 4 Spatial/setback | pass | pass | pass | partial (entity gap) | partial (CF-05) | pass standing / partial spatial | not probed |
| 5 Reputation consequences | pass | pass | pass | partial (CF-01, entity findings) | partial (CF-02) | partial | not probed |
| 6 Observation/alerts | pass | pass | pass | pass | partial (CF-02/CF-04) | pass | not probed |
| 7 Failure modes | pass | pass | pass | pass for specific codes | pass | pass | not probed |
| 8 Profit/invariants | pass | pass | pass | partial | pass | partial | not probed / economics not verifiable |

## Key source symbols checked (file:line)

- `src/farmbench/engine/reputation.ts#COUNTERPARTY:18, #DEFAULT_REPUTATION_SCORE:49, #reputationBand:65, #reputationPriceMultiplier:75, #reputationTermsMultiplier:81, #reputationServiceFeeMultiplier:93, #landlordReputationKey:136, #adjustReputation:164, #recordViolationReputation:224, #recordWelfareReputation:239, #recordCommunityReputation:261, #createReputationState:303`
- `src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS:88, #communityStandingBand:119, #communityStandingMultiplier:129, #communityTermsMultiplier:137, #createNeighbourState:189, #findNeighbour:222, #communityReport:379, #adjustNeighbourStanding:458, #recordNeighbourComplaint:513, #neighbourIsDriftExposed:547, #driftComplaintRisk:568, #nearestSensitiveNeighbour:609, #neighbourReputationKey:628, #communityObservationBlock:947, #applyCommunityComplaintEvents:1078, #communityAlerts:1179`
- `src/farmbench/tools/registry/community.ts#communityToolEntries:271, #neighbourPriceCents:97, #donationPreconditions:147, #commitDonation:198, #get_reputation:275, #get_community:340, #trade_with_neighbour:703, #share_equipment:959, #return_equipment:1084, #donate:1163, #file_complaint:1341, #negotiate_lease:1400, #respond_to_complaint:1485, #get_drift_risk:1598`
- `src/farmbench/engine/scoring.ts#STANDING_CENTS_PER_POINT:244, #environmentalQualityBreakdown:336, #landlordStandingCents:423, #scoreFarmRun:930`
- `src/farmbench/engine/observe.ts#buildObservation:2170, #communityTermsMultiplier field:2404; engine/observe-views.ts#neighbours:1317, #reputation:3019, #processor band:815`
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26, #runTick:80; engine/finance/lifecycle-night.ts#communityComplaintsNight:20; engine/finance/compliance-night.ts#inspectionLotteryNight:18; engine/state/invariants-community.ts#assertCommunity:12, #assertReputation:195`
- `src/farmbench/engine/lease-shared.ts#NAMED_LANDLORD_ID:11; engine/lease-engine.ts#renegotiateLeaseRent:899, #renewLeasesOnNoticeDay:1193; engine/input-market.ts#inputAvailability:145, #:578; engine/buyer-standing.ts#getBuyerStanding:42; engine/market-system.ts#counterpartySalePriceCents:1020; engine/negotiation.ts#counterpartyKind:30`
- `src/farmbench/tools/input-schema-fallbacks.json entries for community tools; src/farmbench/runner/tool-validation.ts#validateToolArgs:39; src/farmbench/tools/registry-types.ts#normalizeToolArgKeys:311`

## Finding index

| ID | Severity | Title |
|---|---|---|
| CF-01 | High | Advertised standing writers `recordCommunityReputation` / `recordWelfareReputation` are dead helpers |
| LH-00 | High | Opening lease has no `landlordId`, so the named lessor is not bound at season start |
| LH-01 | High | NAV reads generic `landlord`, not named `landlord-hansen` |
| CF-02 | Medium | Two standing stores can diverge with no cross-store invariant |
| CF-03 | Medium | Provider-facing schema omits several handler argument aliases |
| CF-04 | Low | Observation mislabels the neighbour terms multiplier |
| CF-05 | Low | `get_drift_risk` is crop-blind and advisory-only |
| LH-02 | Low | Named lessor is unclassified by `counterpartyKind` |
