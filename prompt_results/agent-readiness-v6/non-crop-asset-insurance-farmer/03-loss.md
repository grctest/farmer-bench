# Stage 3 — Loss

Gate: a documented peril damages a real asset recorded in state. Verdict: **PARTIAL**
(incident/event evidence paths exist, but the unconditional asset fallback makes a
peril-free payout reachable — INS-04; incident evidence is not asset-linked — INS-06).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `claim_non_crop_loss` (`insurance.ts:1147`) and read-only `get_non_crop_insurance` (`insurance.ts:906`); caller may pass `incidentId`, `eventId`, hint `lossCents` |
| Registration / availability | `insuranceToolEntries` in `TOOL_REGISTRY` (`registry.ts:172`); handler refuses `UNKNOWN_POLICY` when no encoded policy matches |
| Handler | `resolveNonCropLoss(state, policy, hint, {incidentId, eventId})` (`insurance.ts:1227`) |
| Engine mutation | `deriveNonCropLossCents` (`non-crop-insurance.ts:598`): (1) incident branch — playbook `lossPerDayCents * elapsedDays` capped by asset value and sum insured, **incident kind/id not checked against the insured asset**; (2) event branch — active event this year with `targetMachineId === policyId`, loss via `eventLossCents` capped likewise (machines only); (3) **asset branch — `min(assetValue, sumInsured)` with no incident/event requirement** (`:659`) |
| Scheduler / Night caller | Loss evidence is read at claim time from persisted `extendedSystems.incidents` / `state.events` / asset book values; events/incidents are produced by the event & incident systems upstream |
| Persisted state / invariants | Evidence carries only `{lossCents, source, reference}` (`:514`) — **no evidence day**, which is why the claim handler cannot derive notice timing (INS-01) |
| Observation | Claim result publishes `lossSource`, `lossReference`, `documentedLossCents`; hint is clamped (`clamped` flag) |
| Ledger / NAV | Loss amount feeds `claimPayoutCents` → one `cash`/`other_income` posting on success |
| Exact symbols | `deriveNonCropLossCents`, `resolveNonCropLoss`, `insuredAssetValueCents`, `INCIDENT_PLAYBOOKS`, `eventLossCents` |

**Reality:** because branch (3) always succeeds when the insured asset has positive
book value, `NO_LOSS_RECORD` is unreachable for a real asset and no peril need have
occurred. Structures also cannot use the event branch (machine-targeted events only).
