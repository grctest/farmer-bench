# Stage 7: Failure modes and recovery

## Auditor stance

Seed `farmbench-audit-049-goose`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional (advisory-default caveat).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| Out-of-season sighting | `wildlife.ts:216-222` | source-verified | band 0 outside 30–210; all-zero shortcut (`:234-239`) |
| Stale observation | `freshWildlifeObservation` (`:465-480`) | source-verified | null pressure + age; no alert; hidden damage continues |
| Four-control cap | `:132`, check `:590-592` | source-verified | `RECORD_CAP_EXCEEDED` before ledger |
| Insufficient cash | `:597-599`; scout `tools/registry/wildlife.ts:48-57` | source-verified | `INSUFFICIENT_FUNDS`, no state change |
| Habituation/expiry | `controlEfficacy` (`:262-281`) | source-verified | decays to 0; expired filtered from cap/duplicates (`:584-586`) |
| Duplicate control | `:587-589` | source-verified | `DUPLICATE_CONTROL` before ledger |
| Below-threshold purchase | `:607-609` | source-verified + committed-artifact | opt-in flag only; flag schema-blocked (WLD-goose-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | All failure codes returned by the two registered mutation tools; no shadow path. |
| Reachable | Public args + current state only; no caller-forged values. |
| Executed | Guard order field→product→duplicate→cap→funds→payback→ledger; every failure returns before mutation. |
| Effective | Recovery actionable: re-scout, wait for expiry, top up cash; alerts/tools name enabling action. |
| Observable/recoverable | Specific codes; status discloses staleness and active controls. |
| Settled/durable | No ledger write on rejection; cash/ledger unchanged. |
| Repeatable/economical | Deterministic guards; dispatcher rejection routing not runtime-probed. |

## Stage-specific trace

At day 220 the goose band is `1 − |220−120|/90 = 0`, so the out-of-season sighting returns zeros even though the profile window nominally ends at 150. A 31-day-old record stays in the 12-record array but is excluded from fresh reads. A 5th active control fails even for a different product. A duplicate `repellent` is refused while efficacy >0 and allowed after expiry.

## Stage findings and fixes

WLD-goose-09 (High), WLD-goose-05 (Medium). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after expiry, reinstalling `repellent` succeeds and posts cost once.
- Negative: duplicate/5th-control/insufficient-cash leaves cash and ledger identical.
- Probe status: **not run**.
