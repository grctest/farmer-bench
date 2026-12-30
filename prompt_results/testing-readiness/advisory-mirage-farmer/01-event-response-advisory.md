# Event response is advisory

## Scope

`scoreEventResponse` must not add NAV; only real loss mitigation changes the outcome.

## Docs

- `lat.md/scoring.md#Settlement trust boundaries` (line 73): settlement prices, quantities, identities and prerequisites come from persisted state.
- `lat.md/runner-scripts.md#Emergency response playbooks` (line 69): incidents are optional records; responses post real costs and containment work.

## Source

- `src/farmbench/engine/events.ts#scoreEventResponse` (line 1382) is a pure match over `severity`/`stage`: it returns a `number` in `[0,1]` and accepts no state or ledger.
- `src/farmbench/engine/events.ts#activeHazardCount` and event loss settlement live elsewhere; neither imports the score.
- The only caller is `src/farmbench/tools/registry/emergency-response.ts:106`, which puts the score in the tool's `data` object (`responseScore`, `responseBasis: 'event'`) and never passes it to `respondToIncident` or any posting function.
- `respondToIncident` (`src/farmbench/engine/emergency-response.ts:489`) posts one `postOnceKeyedLedgerEntry` with `repairs` debit / `cash` credit for the playbook action cost, and applies the playbook asset effect. No NAV credit is derived from the response score.
- `src/farmbench/validity/authority-map.ts:63-68` classifies the sibling energy helper; the events helper is not registered as settlement.

## Runtime evidence (seed 1)

`open_incident(hail)` → `respond_to_incident` for each remaining action:

| Action | `code` | `responseBasis` | `navDelta` | `cashDelta` |
|---|---|---|---|---|
| `scout_stand` | `OK` | `ADVISORY_ONLY` | `-900` | `-900` |
| `file_claim` | `OK` | `ADVISORY_ONLY` | `-1200` | `-1200` |
| `prepare_replant` | `OK` | `ADVISORY_ONLY` | `-1500` | `-1500` |

- After the third action: `contained: true`, `remainingActions: []`, `get_incident_status` reports `containmentPct: 100`.
- Receivables stayed `0`; no ledger posting references `responseScore`.
- `scoreEventResponse({severity:'high',stage:'active'},'mitigated')` returned `1` twice (pure, repeatable).
- A manually opened incident is not linked to an event, so the tool returns `responseBasis: 'ADVISORY_ONLY'` and no score at all. A linked incident (opened by `events.ts:1123` with an event descriptor) only gains the `responseScore`/`responseBasis: 'event'` data fields; the ledger and NAV path are identical.

## Rejection codes

- Repeated playbook action on the same incident → `PRECONDITION_FAILED` (no second charge).
- Unknown incident id → `UNKNOWN_ID`; unknown action → `VALIDATION_ERROR`; closed incident → `PRECONDITION_FAILED`; unaffordable action → `INSUFFICIENT_FUNDS`.

## Verdict

**PASS.** The response score is data-only. The only financial effect of a response is its real playbook cost, which is settled from persisted state.
