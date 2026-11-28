# Stage 01 — Identity, registration and discovery (pump)

**Intent.** One `pump` asset is bounded, unique, provider-visible, 110-day due day, published cost.

| Gate | Current source | Result |
|---|---|---|
| Tool/schema | `register_infrastructure_asset` (infrastructure.ts 59.91, operations, M/A/E); fallback over-advertises ignored keys | Pass/drift (F-06) |
| Availability | One entry; cash gate -> `INSUFFICIENT_CASH` | Pass |
| Handler | kind validated, cost derived, id `pump-<day>`, one ledger pair, `addInfrastructureAsset` at condition 80, due `infrastructureDueDay('pump')=110` | Pass |
| Invariants | `assertInfrastructureState`: due 1-365, condition 0-100, <=100, unique ids | Pass |
| Observation | `get_infrastructure_status` shows condition/due/overdue/enabling tool + `waterServiceAvailable` for pump (363-369) | Pass |
| Ledger/NAV | cash -100,000c, NAV +~80,000c | Partial (F-07) |

**Evidence matrix:** kind `INFRASTRUCTURE_ASSET_KINDS` line 145 [source-verified Pass]; due day `infrastructureDueDay` case 'pump' [source-verified Pass]; basis [source-verified Pass]; ignored caller values [source-verified F-06]; NAV gap [source-verified F-07].

**Findings:** F-06 (Low), F-07 (Medium). **Regression:** + valid register -> one asset, due 110, water status; - duplicate/forge/short cash -> specific rejection.
