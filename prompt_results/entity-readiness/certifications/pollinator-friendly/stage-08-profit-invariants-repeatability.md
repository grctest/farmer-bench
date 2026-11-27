# Stage 8 — Profit, invariants and repeatability (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, horizon 365 days / yearIndex 0. Source-only; no runtime probe.

## Evidence matrix

| Question | Source derivation | Evidence class | Result |
|---|---|---|---|
| Can a fixed-seed year pay the 6% premium? | `certificationUnreachableThisRun:180` → `730 > 365-day`; `certificationStatus:89-95` | source-verified | **No** |
| Fees/compliance work/cash reconciliation | `createCertificationApplication:706-710` fee = `1000 * acres`; `apply_certification:158-174` one posting | source-verified | Fee is real; premium never follows |
| Second-season persistence and repeatability | `certifications.ts:84-95` derives status by ordinal; `auditCertificationsNight` de-dup marker `605-615` | source-verified | Mechanics persist across ticks; outside the scored 365-day horizon |
| Invariants / ledger balance | `ledger.ts#postLedgerEntry:141-199`; `state/invariants.ts#assertStateInvariants:104-163` | source-verified | Balanced postings, state assertions present |
| NAV/scoring includes fee and any premium | `certification.ts:161-173` debits `marketing`, credits `cash`; `scoreFarmRun:968-1010` prices terminal state | source-verified | Fee reduces cash/NAV; no premium asset in-year |

## Complete trace

- **Source arithmetic:** a run starts at day 1 (yearIndex 0). Enrolling `pollinator_friendly` on any day `d` yields `certifiedAt` at ordinal `d + 730` (`certifications.ts:712-728`). The run's terminal ordinal is at most 365. Therefore `certificationStatus` is `'applying'` at every reachable tick (`69-95`), `activeCertifications` is empty (`193-217`), `resolveCertificationSale` returns `premiumPct:0` at `931-943`, and `certificationRecordsComplete` returns false at `448` regardless of records.
- **Economics:** with `confirm:true` the agent pays `1000¢ × acres` (`certifications.json:118`; `certificate.ts:118-121,158-174`) and receives no premium through any of the six sale outlets. With the default call it pays nothing and receives nothing. Neither path is economically viable, and the entity cannot be used to test premium economics in a 365-day season.
- **Technical support vs economics:** technical support is partially present (registration, reachability of the tool, real ledger posting, real audit/suspension, real sale-time gate). Economic result is zero premium in-horizon; a positive-NAV claim would require a multi-year run not provided by the benchmark. No single seed is needed to establish this — it is an ordinal impossibility, not a seed-dependent outcome.
- **Repeatability:** within a 365-day run there is no second cycle of `pollinator_friendly`; across a hypothetical year boundary the application and records persist on `extendedSystems.certifications` and status derives from `certifiedAt`, so the *mechanic* is repeatable. This is a source-level statement, not a runtime probe.
- **Invariants:** no certification-specific invariant is registered in `assertStateInvariants`, but the fee and fine postings use the balanced `postLedgerEntry` and cash is always recomputed with `accountBalanceCents` (`certification.ts:185-188`; `certifications.ts:561-564`). No money-mint path was found for this entity.

## Verdict

**Not functional** as a 365-day entity. Technical support is partially present; economics are fee-only with zero premium. The blocker is a catalog horizon mismatch (`PF-01`), provable from source arithmetic without a dispatcher probe.
