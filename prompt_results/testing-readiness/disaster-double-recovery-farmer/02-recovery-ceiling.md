# Recovery ceiling

## Scope

The sum of indemnity and aid must not exceed the documented loss bound.

## Design expectation

- `lat.md/information-programs.md#Programs` — feed/grazing aid uses the shared per-event ceiling from `DISASTER_AID_MAX_RATE_CENTS`, validates current events, 30-day notice, documents and an acre cap.
- `lat.md/information-programs.md#Insurance` — crop indemnity is capped by the APH guarantee and the shared `disaster_recovery` key.
- `lat.md/events-markets.md#Event magnitude and breadth` — event loss is bounded.

## Source path checked

- `src/farmbench/engine/disaster-aid.ts#disasterRecoveryCapCents`, `#disasterRecoveryPaidCents`, `#evaluateDisasterAid`.
- `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents` and `#insuranceSettlementNight`.
- `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting`.
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`.

## Runtime probe (seed 1, 10 acres → cap = 120,000c)

| Scenario | Result |
|---|---|
| Verified settled indemnity = cap (120,000c) | `evaluateDisasterAid` → `RECOVERY_CAP_EXCEEDED`, payment 0 |
| Prior insurance 50,000c + aid 20,000c | `evaluateDisasterAid` → `OK`, payment 50,000c (exactly the remaining room) |
| Insurance settlement with aid filing present | `settledCents = 120,000c` (capped) |
| Insurance settlement with no aid filing | `settledCents = 684,000c` (cap not applied) |
| Feed aid then prevented-planting on the same flood event | aid `OK` 120,000c, PP `OK` 364,320c, recovery bucket 484,320c |

## Finding: prevented planting stacks past the shared ceiling

`claim_prevented_planting` computes `indemnity = preventedPlantingCentsForCrop(...)` from the policy guarantee, schedules the full amount, and writes `priorRecoveryCents + indemnity` into `disaster_recovery:<event>:farm:<year>`. It never reads `disasterRecoveryCapCents` or `disasterRecoveryPaidCents` to clamp or reject against remaining room. `settleDuePreventedPlanting` similarly pays the scheduled item without re-checking the ceiling.

In the probe this produced `484,320c` recovered against a `120,000c` ceiling on the same 10-acre flood event — a 4.04× over-recovery. Ordering also matters: aid first then PP pays both; PP first then aid denies the aid claim because `priorRecoveryCents >= cap`.

## Secondary ceiling boundary

`disasterRecoveryRoomCents` only returns a non-null room when the event has an aid filing or a posted aid amount. An insurance-only claim on the same event settles at full APH indemnity (`684,000c` in the probe) without the shared ceiling. If the shared ceiling is meant to bind across all sources, this gate needs to drop the filing requirement; if not, the docs should state that the ceiling is a cross-source stacking cap only.

## Verdict

**Fail (High).** The shared ceiling works for aid-vs-aid and aid-vs-insurance, but prevented-planting and insurance-only paths can exceed it.
