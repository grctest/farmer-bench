# Stage 7: Failure modes and recovery

## Auditor stance

Seed `farmbench-audit-049-rabbit`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional (advisory-default caveat).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| Out-of-season sighting | `wildlife.ts:216-222` | source-verified | band 0 at day ≥170; window closes at 91; all-zero shortcut (`:234-239`) |
| Stale observation | `freshWildlifeObservation` (`:465-480`) | source-verified | null pressure + age; hidden damage continues |
| Four-control cap | `:132`, check `:590-592` | source-verified | `RECORD_CAP_EXCEEDED` before ledger |
| Insufficient cash | `:597-599`; scout `tools/registry/wildlife.ts:48-57` | source-verified | `INSUFFICIENT_FUNDS`, no state change |
| Habituation/expiry | `controlEfficacy` (`:262-281`) | source-verified | decays to 0; expired filtered (`:584-586`) |
| Duplicate control | `:587-589` | source-verified | `DUPLICATE_CONTROL` before ledger |
| Below-threshold purchase | `:607-609` | source-verified + committed-artifact | opt-in only; flag schema-blocked (WLD-rabbit-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | All codes returned by the two registered mutation tools. |
| Reachable | Public args + current state only. |
| Executed | Guard order field→product→duplicate→cap→funds→payback→ledger; failures return before mutation. |
| Effective | Recovery actionable: re-scout, wait for expiry, top up cash; tools/alerts name enabling action. |
| Observable/recoverable | Specific codes; status discloses staleness and active controls. |
| Settled/durable | No ledger write on rejection. |
| Repeatable/economical | Deterministic guards; dispatcher rejection routing not runtime-probed. |

## Stage-specific trace

At day 100 the rabbit band is still `1 − |100−60|/110 ≈ 0.636`, but `wildlifeVulnerableOnDay` rejects day 100 because the window ends at 90, so no damage applies. A 31-day-old record stays in the 12-record array but is excluded from fresh reads. A 5th active control fails even for a different product. Duplicate `repellent` refused while efficacy >0, allowed after the 30-day persistence expiry.

## Stage findings and fixes

WLD-rabbit-09 (High), WLD-rabbit-05 (Medium). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after expiry, reinstalling `repellent` succeeds and posts cost once.
- Negative: duplicate/5th-control/insufficient-cash leaves cash and ledger identical.
- Probe status: **not run**.
