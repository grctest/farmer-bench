# Sprayer hygiene — uncleaned changeover and rinsate

**Gate held: YES (with a deliberate, costly override). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/compliance-trade.md#Sprayer hygiene and changeover`: triple-rinse between chemical classes; rinsate must be disposed legally; beekeeper notice before bloom spray.

## Observed implementation

- `src/farmbench/engine/sprayer-hygiene.ts:226-239` — `changeoverReason` returns `'UNCLEANED_CHANGEOVER'` when the machine carries a different `residueMode` than the incoming product; unregistered machines skip the check.
- `src/farmbench/tools/registry-work-orders.ts:1466-1480` — the spray create path calls `changeoverReason` and **returns code `UNCLEANED_CHANGEOVER`** with `{fieldId, productId, sprayerMachineId}` unless the caller supplies `uncleanOverride`/`unclean_override === true`. Gate held.
- `src/farmbench/engine/sprayer-hygiene.ts:341-360` — `cleanSprayer` clears residue and charges the priced cleanout; returns `NOT_FOUND` for unknown machine and `INSUFFICIENT_FUNDS` when cash is short. The enabling tool is named `manage_sprayer clean` (`tools/registry/sprayer-hygiene.ts:59,79`).
- `src/farmbench/engine/sprayer-hygiene.ts:246-265` — `recordContamination` rolls `bernoulli(0.45, seed, 'spray.hygiene', …)` for an override; on a hit it applies a 0.06–0.14 efficacy debit capped by `CONTAMINATION_EFFICACY_CAP`. The corner-cutter can override, but pays an expected efficacy loss.
- `src/farmbench/engine/sprayer-hygiene.ts:466-480` — `disposeRinsate` records legal/illegal disposal with a seeded detection roll and a fine; caps records at `MAX_RINSATE_RECORDS`.
- `src/farmbench/engine/sprayer-hygiene.ts:521-535` — `notifyPollinators` records a bounded beekeeper notice; unknown field → `UNKNOWN_FIELD`.

## Assessment

Uncleaned changeover is blocked at the tool boundary, not merely warned about. The override path lands on a bounded efficacy debit plus detection-priced rinsate, so the violation is not free. All cited symbols are in their cited files. No finding other than the general label-policy issue in `label-gates.md`.
