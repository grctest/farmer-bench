# Stage 2 — Construction cash, lead and placement (flower cooler)

**Intent.** A build action debits published construction cost once, applies lead time, creates a condition-100 structure with resale value, and refuses duplicate/blocked builds.

| Gate | Current source | Result |
|---|---|---|
| Build path | `STRUCTURE_BUILD_SPECS` (infrastructure-assets.ts 207-239) covers only barn/machine_shed; `buildFixedStructure`/`buildGrainBinStructure` (285-407) have no cooler variant | Fail (F-C4) |
| Ledger | No cooler construction `postLedgerEntry` anywhere | Fail (F-C4) |
| Placement | `infrastructureBlocksField` exists but no cooler placement calls it | Fail (F-C1/F-C4) |

**Evidence matrix:** build specs [source-verified F-C4]; ledger absence [source-verified F-C4]; no cooler structure row [source-verified F-C1].

**Findings:** F-C4 (High), F-C1 (Critical). **Regression:** + (post-fix) build -> cash debited once, NAV rises by condition-priced basis; - duplicate build/ledger replay posts no second charge.
