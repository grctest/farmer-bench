# Stage 01 — Identity, registration and discovery (gate)

**Intent.** One `gate` asset is bounded, uniquely identified, provider-visible, 140-day due day, published cost.

| Gate | Current source | Result |
|---|---|---|
| Tool/schema | `register_infrastructure_asset` (infrastructure.ts order 59.91, operations, M/A/E); fallback schema over-advertises ignored keys | Pass/drift (F-06) |
| Availability | One `infrastructureToolEntries` entry; cash gate -> `INSUFFICIENT_CASH` | Pass |
| Handler | Validates kind, derives cost, id `gate-<day>`, posts one ledger pair, calls `addInfrastructureAsset` at condition 80, due `infrastructureDueDay('gate')=140` | Pass |
| Mutation/invariants | `addInfrastructureAsset` rejects duplicate/unknown kind, stamps `registeredYearIndex`; `assertInfrastructureState` bounds 1-365 / 0-100 / <=100 assets / unique ids | Pass |
| Observation | `get_infrastructure_status` (phase *) shows condition, due day, overdue, enabling tool | Pass |
| Ledger/NAV | Cash -100,000c, NAV +~80,000c opening asymmetry | Partial (F-07) |

**Evidence matrix:** kind `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (line 140) [source-verified Pass]; due day `infrastructure-service.ts#infrastructureDueDay` [source-verified Pass]; basis 100,000c [source-verified Pass]; ignored caller values (infrastructure.ts 166-171) [source-verified F-06]; NAV gap (scoring-nav-helpers.ts 35-48) [source-verified F-07].

**Findings:** F-06 (Low), F-07 (Medium). **Regression:** + valid register -> one asset, cash once, due 140; - duplicate/forge/insufficient cash -> specific rejection, no mutation.
