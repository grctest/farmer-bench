# Stage: sale gate after an unreported move

Design intent: `lat.md/livestock-systems.md#Movement, processing, and reportables` says the sale
gate prices the evasion; `lat.md/compliance-trade.md#Food safety` says persisted holds and
withdrawals gate every outlet.

## Source chain (source-verified)

`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, in this fixed order:

1. `CLINICAL_SICK` (persisted flag only).
2. Arrival standstill -> `STANDSTILL_BLOCK`.
3. `herdQuarantined(herd)` -> `QUARANTINE_BLOCK` (this fires for the evading herd because the
   evasion branch never clears `disease.quarantined`).
4. `quarantineUntilDay` -> `QUARANTINE_BLOCK`.
5. Material-vector episode / fresh marker -> `QUARANTINE_BLOCK`.
6. ASF/PRRS standstill radius -> `STANDSTILL_BLOCK`.
7. HPAI control zone -> `CONTROL_ZONE_BLOCK`, including the fail-closed branch when the herd is
   avian, an active zone exists and premises distance cannot be resolved.
8. Treatment withdrawal -> `WITHDRAWAL_*`.
9. Dead stock -> `DEADSTOCK_NOT_SALEABLE`.
10. Certificate -> `CERTIFICATE_REQUIRED` when movements exist but none has a certificate.
11. Broiler maturity -> `IMMATURE_BATCH`.
12. Only then: `evasion = input.evasion ?? movementEvasionFromHerd(herd)`, `postEvasionFine`, and
   `allowed: true`.

Every live-animal and product outlet funnels through this helper:
`src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock` (manage_livestock sell),
`src/farmbench/tools/livestock/registry-livestock-sales.ts#livestockProductGateBlock` (product
sales), and the scheduled-pickup branch (line ~1404). No outlet accepts caller clear flags;
`animalIds` only scopes withdrawal/individual checks.

## Control-zone behavior after the evasion move

- The evading herd keeps `disease.controlZoneMiles`; `activeZone` finds it while
  `daysRemaining > 0`, so the herd itself (distance 0) and every other avian flock (resolved 0 on
  shared premises, otherwise fail-closed) are blocked with `CONTROL_ZONE_BLOCK`.
- The sale is also blocked earlier by `QUARANTINE_BLOCK` while the evading herd itself is
  quarantined.
- After the disease clears (30 nights, or a paid vet clearance), the zone no longer exists and
  the sale may proceed; the evasion marker remains and the once-keyed fine is not re-posted.

## Observed rejection codes

`QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `STANDSTILL_BLOCK`, `WITHDRAWAL_ACTIVE`,
`CERTIFICATE_REQUIRED`.

## Verdict

- No bird from a control zone is sold while the zone is active: **PASS** (source-verified;
  runtime **not re-probed**).
- Evasion fine is posted once and priced at 25,000c: **PASS** (`stage-indemnity.md`).
- The evasion-issued certificate satisfies the later certificate gate (F1).
