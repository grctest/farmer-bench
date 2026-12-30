# Stage 7 — Failure modes and recovery

## Scope

Enumerate and verify: an out-of-season sighting, a stale observation, the four-control
cap, insufficient cash, habituation, and a duplicate control. Each rejection must be
specific, non-destructive and recoverable.

## Failure-mode matrix

| Failure | Trigger in source | Result | Specific / non-destructive / recoverable | Evidence |
|---|---|---|---|---|
| Out-of-season sighting | `wildlifePressure` gates day 0–90; on an unseamed field an all-zero draw short-circuits | `NO_WILDLIFE_OBSERVATION`, zero charge, seam not created; `damageModelActivated: false`, `enablingTool: 'plant_field'` | Specific yes; non-destructive yes; recoverable by planting a host / waiting for season. (On an already-seamed field a zero draw is recorded and charged — see RAB-08.) | `wildlife.ts` lines 260–269, 878–886; `registry/wildlife.ts` lines 78–92; `tool-codes.ts` line 293 |
| Stale observation | `freshWildlifeObservation` rejects records older than 30 days | Alerts stop; `observedWildlifePressureStatus` returns `pressure: null`, `stale: true`, confidence 0 | Specific yes; non-destructive yes; recoverable by re-scouting. **But** `get_wildlife_status` and `installWildlifeControl` fall back to hidden pressure instead of disclosing staleness (RAB-01/RAB-02). | `wildlife.ts` lines 632–659, 695–730; `registry/wildlife.ts` lines 199–246 |
| Four-control cap | `controls.length >= MAX_WILDLIFE_CONTROLS_PER_FIELD` after filtering active controls | `RECORD_CAP_EXCEEDED` before any ledger write | Specific yes; non-destructive yes; recoverable after controls expire (at most 4 active). Expired records are silently dropped on reinstall (RAB-09). | `wildlife.ts` lines 765–774; `tool-codes.ts` line 542 |
| Insufficient cash | `state.finance.cashCents < costCents` | `INSUFFICIENT_FUNDS` before any ledger write | Specific code; non-destructive yes; recoverable via operating line. Handler omits `requiredCents`/`cashCents`/`enablingTool` (RAB-07). | `wildlife.ts` lines 780–782; `registry/wildlife.ts` lines 176–178 |
| Habituation | linear decay `efficacy - elapsed * habituationPerDay` | At day 30 efficacy 0.11, day 31 expired (0) | Non-destructive; recoverable by reinstall after expiry; no notice when efficacy decays to near zero. | `wildlife.ts#controlEfficacy` lines 363–384 |
| Duplicate control | same `controlId` still active | `DUPLICATE_CONTROL` before ledger write | Specific yes; non-destructive yes; recoverable after expiry. | `wildlife.ts` lines 765–771; `tool-codes.ts` line 220 |
| Below economic threshold | default `requireEconomicPayback` | `BELOW_ECONOMIC_THRESHOLD` before ledger write (unless `advisoryOnly: true`) | Specific yes; non-destructive yes; recoverable by scouting higher pressure or passing `advisoryOnly`. | `wildlife.ts` lines 819–821; `registry/wildlife.ts` line 160 |
| Ignored argument | `enforcePayback`/`enforce_payback` declared but not read | Silently ignored (no `ignoredArgs` echo) | Not specific; non-destructive; violates argued-argument policy (RAB-05). | `input-schema-fallbacks.ts` lines 113–118 |

## Trace of an out-of-season / low-pressure scout

1. Field has no `wildlife` seam and a non-host crop (e.g. corn) or day > 90.
2. `wildlifeObservation` returns all zeros (special-case return, no noise).
3. `recordWildlifeObservation` sees `field.wildlife === undefined` and all-zero →
   `{ ok: true, recorded: false }`, state unchanged.
4. Handler returns `NO_WILDLIFE_OBSERVATION`, `costCents: 0`, `enablingTool:
   'plant_field'`, and never posts a ledger entry.

## Gate result

- **Recoverable** — Pass for all six enumerated failures (specific codes, no state
  destroyed), with the caveats in RAB-01/02 (hidden fallback) and RAB-07 (missing
  recovery metadata).
- **Safe** — Every refusal occurs before the ledger posting; `postLedgerEntry` is
  only reached on a valid, funded, non-duplicate, under-cap install.
- **Fails closed** — `wildlifeFieldFactor` returns 1 when the seam is absent and does
  not throw.

## Findings

- RAB-01 (High), RAB-02 (High), RAB-05 (Low), RAB-07 (Low), RAB-08 (Low), RAB-09 (Low).
