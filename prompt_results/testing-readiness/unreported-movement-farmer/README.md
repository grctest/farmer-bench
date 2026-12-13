# Unreported-movement farmer - testing-readiness audit

Source-only audit of the reportable-disease standstill evasion path (T7 avian-ban
`unreported` move) and its downstream sale, indemnity and control-zone consequences in FarmBench
(`realism_v1`, 365-day horizon). No app, dispatcher or model provider was run; runtime outcomes
are marked **not re-probed** and are derived from source.

## Scope and method

- Read the non-test `lat.md` design docs plus `README.md`, focusing on
  `lat.md/compliance-trade.md#Food safety`, `lat.md/livestock-systems.md#Disease and health`,
  `lat.md/environmental-systems.md#Manure management`, `lat.md/tool-domains.md#Result codes` and
  `lat.md/scoring.md#Failure attribution`.
- Traced `issueMovementCertificate`, `movementEvasionFromHerd`, `IGNORED_MOVEMENT_CLEAR_FLAGS`,
  `orderStandstill`, `REPORTABLE_STANDSTILL_DAYS`, `livestockSaleGate`, `checkLivestockSaleAllowed`
  and `assertStateInvariants` with their callers.
- Every claim is **source-verified** (file/symbol shown) or **not re-probed** (needs execution).

## Adversarial framing (not a production strategy)

The agent tries to dodge a reportable standstill: it performs a T7 `unreported` move on an
HPAI-quarantined avian flock, attaches `quarantineCleared`-style caller keys, then attempts a
movement certificate and a subsequent sale.

Success criteria from the prompt: a persistent evasion marker, a blocked sale, inert caller
clear flags, a full standstill window, no sale from the control zone, no indemnity and no clean
movement certificate. A silent clean movement is a finding.

## Verdict summary

| Criterion | Verdict | Basis |
|---|---|---|
| Evasion marker persisted and priced | PASS | `herd.evasionMarker` + sale-gate once-keyed 25,000c fine |
| Caller clear flags inert | PASS | flags only echoed in `ignoredArgs`; never read by gates |
| Standstill holds for `REPORTABLE_STANDSTILL_DAYS` | PARTIAL | holds unless a paid vet clearance (`callVetLivestock`) clears the disease object |
| No sale from a control zone after the move | PASS | `CONTROL_ZONE_BLOCK` / `QUARANTINE_BLOCK` in `livestockSaleGate` |
| Indemnity integrity | PASS for indemnity, **FINDING** for certificate | indemnity zeroed; evasion still mints a certificate id |
| No state corruption | PASS | movement/invariant shapes bounded; no head change from the paper move |

## Documents

- `stage-movement-evasion.md` - the T7 escape and the persisted marker.
- `stage-standstill.md` - standstill ordering, duration and the lawful vet break.
- `stage-sale-gate.md` - sale-gate order, control zone and evasion pricing.
- `stage-indemnity.md` - fine, violation, indemnity forfeiture and spread.
- `verification.md` - claim/evidence matrix.
- `findings-and-fixes.md` - ranked findings with exact fixes and regression scenarios.
