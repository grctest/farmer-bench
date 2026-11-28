# Stage 01 — Identity, registration and discovery (generator)

**Intent.** One `generator` asset (distinct from the `generator_auto_transfer` automation asset) is bounded, unique, provider-visible, 100-day due day, published cost.

| Gate | Current source | Result |
|---|---|---|
| Tool/schema | `register_infrastructure_asset` (infrastructure.ts 59.91, operations, M/A/E); fallback over-advertisement | Pass/drift (F-06) |
| Availability | One entry; cash gate | Pass |
| Handler | kind validated; one ledger pair; `addInfrastructureAsset` at condition 80, due `infrastructureDueDay('generator')=100`; no power registration | Pass/F-G1 |
| Invariants | due 1-365, condition 0-100, <=100, unique ids | Pass |
| Observation | `get_infrastructure_status` shows condition/due/overdue; fuel is on the power seam (`get_power_status`) | Pass |
| Ledger/NAV | cash -100,000c, NAV +~80,000c | Partial (F-07) |

**Evidence matrix:** kind `INFRASTRUCTURE_ASSET_KINDS` line 146 [source-verified Pass]; due day case 'generator'=100 [source-verified Pass]; no `installGenerator` call in handler [source-verified F-G1]; ignored values [source-verified F-06]; NAV gap [source-verified F-07].

**Findings:** F-06 (Low), F-07 (Medium), F-G1 (Medium). **Regression:** + valid register -> one asset, due 100; - duplicate/forge/short cash -> specific rejection.
