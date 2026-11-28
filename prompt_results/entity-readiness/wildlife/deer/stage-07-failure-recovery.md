# Stage 7: Failure modes and recovery

## Auditor stance

Seed `farmbench-audit-049-deer`, ruleset `standard`, planted host field, 365-day horizon. **Stage verdict: Functional (with advisory-default caveat).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| Out-of-season sighting | `wildlifePressure` (`wildlife.ts:216-222`) | source-verified | seasonal band → 0; observation returns all-zero shortcut (`:234-239`) |
| Stale observation | `freshWildlifeObservation` (`:465-480`), status (`:505-533`) | source-verified | null pressure + age; no alert; damage still follows hidden pressure |
| Four-control cap | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:132`), check (`:590-592`) | source-verified | `RECORD_CAP_EXCEEDED` before ledger write |
| Insufficient cash | `installWildlifeControl` (`:597-599`), scout (`tools/registry/wildlife.ts:48-57`) | source-verified | `INSUFFICIENT_FUNDS`, no state change |
| Habituation/expiry | `controlEfficacy` (`:262-281`) | source-verified | efficacy decays to 0; expired controls filtered from cap/duplicates (`:584-586`) |
| Duplicate control | `installWildlifeControl` (`:587-589`) | source-verified | `DUPLICATE_CONTROL` before ledger write |
| Below-threshold purchase | `wildlife.ts:607-609` | source-verified + committed-artifact | `BELOW_ECONOMIC_THRESHOLD` only when the opt-in flag reaches the handler; flag blocked by schema (WLD-deer-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | All failure codes are returned by the single registered install/scout tools; no shadow path. |
| Reachable | Each rejection requires only public arguments and current state; no hidden caller-forged values. |
| Executed | Guard order: field → product → active-duplicate → cap → funds → optional payback → ledger (`wildlife.ts:577-631`). All failure branches return before any mutation, so they are non-destructive. |
| Effective | Recovery is actionable: re-scout for fresh values, wait for recovery/expiry for cap/duplicate, or top up cash; alerts/tools name the enabling action. |
| Observable/recoverable | Error codes are specific; `get_wildlife_status` discloses staleness and active controls so the agent can diagnose. |
| Settled/durable | No ledger write on rejection; cash/ledger unchanged by construction. |
| Repeatable/economical | Guard paths are deterministic for a fixed seed; no runtime probe of dispatcher rejection routing. |

## Stage-specific trace

An out-of-season deer sighting at day 300 produces 0 pressure because `|300−210|/150 = 0.6 → band 0.4` (still nonzero until day 360; exactly 0 at ≥360). A stale record (age >30) is retained in the 12-record array but excluded from fresh reads. A 5th active control on the same field fails even if the 5th is a different product, because the cap counts all active controls. A duplicate `repellent` installed while the first still has efficacy >0 is refused; after expiry it may be reinstalled.

## Stage findings and fixes

WLD-deer-09 (High, enforcement flag blocked) and WLD-deer-05 (Medium, advisory default). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after expiry, reinstalling `repellent` succeeds and posts cost once.
- Negative: duplicate active control, 5th control, or insufficient cash leaves cash/ledger identical to pre-call state.
- Probe status: **not run**.
