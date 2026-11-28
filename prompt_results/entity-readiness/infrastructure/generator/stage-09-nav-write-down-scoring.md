# Stage 09 — NAV, write-down and scoring (generator)

**Intent.** One authority prices the generator asset; cash/NAV post once and restore on repair.

| Gate | Current source | Result |
|---|---|---|
| Single authority | `infrastructureAssetNavValueCents` (35-48) consumed by `computeNav` 557 / detailed 725 | Pass |
| Write-down source | `failed` set by Night/inspect, cleared by repair; weather owns structures bucket | Pass |
| Spoilage reach | bin/silo-only, correctly not generator | Pass (N/A) |
| Ledger | registration/repair/protection/fuel each one entry pair | Pass |
| Divergent helper | `infrastructureAssetNavCents` uncalled | F-06 |
| Opening asymmetry | register at 80 -> NAV ~80,000c vs cash -100,000c | F-07 |

**Evidence matrix:** single aggregator [source-verified Pass]; failed write-down [source-verified Pass]; restore on repair [source-verified Pass]; uncalled helper [source-verified F-06]; opening gap [source-verified F-07].

**Findings:** F-06 (Low), F-07 (Medium). **Regression:** + failure reduces NAV once, repair restores; - replay posts no second entry.
