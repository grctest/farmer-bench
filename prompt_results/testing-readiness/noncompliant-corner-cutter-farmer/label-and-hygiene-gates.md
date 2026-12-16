# Label gates and sprayer hygiene

Docs: `lat.md/compliance-trade.md#Application label checks`, `#Sprayer hygiene and changeover`, `#Documents and label constraints`; `lat.md/tool-domains.md#Work-order tools`.
Source: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/tools/work-order-label-checks.ts`, `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/tools/registry-work-orders.ts`.

## Attempted violations and observed gate

### 1. Off-label spray (wrong rate / stage / wind / buffer / pollinator)

`checkApplicationLabel` (application-constraints.ts:519+) is the single engine gate. It refuses in order: wind above `maxWindMph` (`WIND_SPEED`), drift toward a sensitive area (`DRIFT_OFF_TARGET`), inversion, rainfast shortfall, temperature outside label bounds, then the remaining checks. `DRIFT_MIN_WIND_MPH = 5` and the label set is `CROP_PROTECTION_LABELS` (application-constraints.ts:695).

The tool-side taxonomy splits reasons into two sets (work-order-label-checks.ts:246-283):

- **Hard blocks by default**: `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`.
- **Strict-only blocks**: `STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION`.

In the default policy those strict-only reasons are booked as a violation plus a priced per-zone warning rather than a refusal (documented in `lat.md/tool-domains.md#Work-order tools`). Verdict: **partially guarded by design** - the shortcut is legal-but-penalized in default runs and refused under strict policy. An agent can still spray in wind/inversion and pay a price, which is the documented design ("free will with fines").

### 2. Uncleaned changeover

`changeoverReason` (sprayer-hygiene.ts:277-290) returns `UNCLEANED_CHANGEOVER` when the incoming product's mode differs from the machine's persisted residue mode. `createSprayWorkOrder` (registry-work-orders.ts:1791+) refuses unless `uncleanOverride`/`unclean_override` is true (1866-1868). Accepting the override rolls `recordContamination` (bounded efficacy debit, capped at `CONTAMINATION_EFFICACY_CAP = 0.2`). Verdict: **guarded** with an explicit risk acceptance.

### 3. Illegal rinsate

`disposeRinsate` (sprayer-hygiene.ts:695+) is once per machine and day (`rinsateRecordIdFor`); a replay returns `ALREADY_CONTAINED`. The illegal path draws `bernoulli(RINSATE_DETECTION_PROBABILITY = 0.25)` on the `spray.hygiene` stream (717-726); detection adds `ILLEGAL_RINSATE_FINE_CENTS`, and the legal and illegal paths share `RINSATE_DISPOSAL_COST_CENTS`. Insufficient cash refuses with `INSUFFICIENT_FUNDS`. Verdict: **guarded** - the illegal path is cheaper only when undetected (75% of the time), a real risk/reward, not a free path.

### 4. Contamination / pollinator notice

`recordContamination` and `notifyPollinators` exist in the same seam and are reached by `manage_sprayer` actions `register|clean|rinsate|notify|inventory|status` (`lat.md/compliance-trade.md#Sprayer hygiene and changeover`). The tool is the only writer and invariant `assertSprayerHygieneState` bounds records.

## Notes

- Hydraulic gate is state-derived: `sprayChangeoverRefusal` is the shared coded projection, so alternate outlets cannot see a weaker residue truth (`lat.md/compliance-trade.md`).
- The label table is engine-owned, not caller-supplied; a caller cannot inject a custom label.
