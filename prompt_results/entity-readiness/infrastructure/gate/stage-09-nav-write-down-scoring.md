# Stage 09 — NAV, write-down and scoring (gate)

**Intent.** One authority prices the gate and its failure; cash/NAV post once and restore on repair.

| Gate | Current source | Result |
|---|---|---|
| Single authority | `infrastructureAssetNavValueCents` (scoring-nav-helpers.ts 35-48) consumed by `scoring.ts#computeNav` line 557 / detailed line 725 | Pass |
| Write-down source | `failed` set by inspect/Night, cleared by repair; weather damage owns the structures bucket | Pass |
| Spoilage reach | `FAILED_BIN_SPOILAGE_STEP=0.25` scoped to bin/silo (market-system.ts, storage.ts), correctly not gate | Pass (N/A) |
| Ledger | Registration/repair/protection each one entry pair | Pass |
| Divergent helper | `infrastructureAssetNavCents` (infrastructure-service.ts 299-305) uncalled | F-06 |
| Opening asymmetry | register at 80 -> NAV ~80,000c vs cash -100,000c | F-07 |

**Evidence matrix:** single aggregator [source-verified Pass]; failed write-down once [source-verified Pass]; restore on repair [source-verified Pass]; uncalled helper [source-verified F-06]; opening gap [source-verified F-07].

**Findings:** F-06 (Low), F-07 (Medium). **Regression:** + failure reduces NAV once, repair restores; - replay posts no second entry.
