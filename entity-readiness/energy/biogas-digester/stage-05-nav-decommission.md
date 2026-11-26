# Stage 05 — NAV and decommission — biogas digester

Gate classification: **Pass**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `digesterNavDeltaCents` = 1,000,000 + 1,200,000 − 2,000,000 | `diversified-enterprises.ts#digesterNavDeltaCents:870-877` |
| source-verified: structure appended with 60% resale basis | `diversified-enterprises.ts#buildDigester:945-955` |
| source-verified: NAV reads structures and cash once | `scoring.ts#collectRawSums:537-553`, `#assembleNav:663-685` |
| source-verified: single condition write-down owner | `scoring.ts#structureNavBasisCents:273`, `#structureWriteDownCents:282` |
| source-verified: no decommission payable for digesters | `buildDigester` posts only capital; contrast energy site `:606-622` |
| source-verified: power continuity bucket neutral | `scoring.ts#environmentalQualityBreakdown:446-453` |

## Full implementation trace

Public tool/actions: `build_digester`, `retire_enterprise` (`target:'digester'`), `get_enterprise_status`, internal `computeNav`/`computeDetailedNav`.
Schema/registration: all registered once in `diversificationToolEntries`; generated schemas; `retire_enterprise` accepts `enterpriseId`/`target`/`enterprise`/`id` aliases normalized at dispatch.
Availability: M/A/E mutations; status phase `*`; retire checks that a digester exists.
Handler → engine mutation: build appends structure and ledger posting; retire computes realized proceeds from `diversifiedDisposalProceedsCents` (structure resale × `energyCapacityFactor(condition)`), posts cash/other_income, removes the structure and digester record. No field seam is touched.
Engine mutation: structure condition can fall through `structuresWearNight` or storm damage; scoring prices that condition once via `structureWriteDownCents`; no second NAV bucket for the digester.
Scheduler/Night: `runTick` includes finance and scoring; no Night digester settlement or decommission roll.
Observation/alert: status returns `navDeltaCents` at build time and annual revenue; it does not return current structure condition (F-09); `computeDetailedNav` exposes the structure bucket.
Ledger/NAV/settlement: capital −2,000,000¢ cash, +1,000,000¢ annual cash, +digestate inventory basis; structure +1,200,000¢; no double count with the power bucket (neutral, no producer).
Invariants: hub checks ledger/cash equality and structure bounds; digester records unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The digester structure reaches `computeNav`/`computeDetailedNav` exactly once and does not double-count with power or environmental-quality buckets. Decommission is simply absent for this asset (no liability posted), which matches source but is not a real cleanup obligation.
