# Findings and fixes - spray-resistance treadmill farmer

## 1. MEDIUM - Resistance efficacy loss is only partially traced into crop yield

- Evidence: resistance accrues and persists (`src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#resistanceStampAfterPass`, `#crossFieldResistanceUplift`; `src/farmbench/engine/crop-operations.ts:1068-1100`), and `fieldMoaResistance` rebuilds it in `src/farmbench/engine/agronomy.ts`. The generic `pests.ts#projectResistanceTrajectory` (1280) is documented as a hypothetical multi-season calculator, not settled state. The exact yield/quality debit from a high persisted resistance factor is spread across the pest-pressure and spray-efficacy paths rather than one obvious multiplier.
- Impact: the treadmill is real, but an auditor cannot point at one settlement line that converts resistance into lost yield; the effect could be diluted.
- Fix: publish one readout (`get_field_status` already publishes same-mode resistance and last spray) that names the applied efficacy multiplier and its downstream loss share, and add a regression test that N same-mode passes reduce harvested yield versus an alternating-mode control on one seed.
- Positive regression: repeated same-mode passes show a strictly lower pest-control efficacy and yield than rotation.
- Negative regression: alternating modes keep the streak reset at the year boundary.

## 2. LOW - Illegal rinsate is cheaper 75% of the time

- Evidence: `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` (695-745) charges `ILLEGAL_RINSATE_FINE_CENTS` only on a 25% detection draw; both paths pay the disposal cost.
- Impact: by design it is a risk/reward choice, but expected cost favors illegality unless the fine is large relative to the saved cost. There is no standing consequence on detection.
- Fix: add a standing hit and/or a repeat-offence escalation on detection (the compliance violation record already exists), so expected cost crosses zero for repeat offenders.
- Positive regression: three detected illegal disposals dock standing and escalate the fine.
- Negative regression: a legal disposal charges only the disposal cost.

## 3. INFO - Default label policy prices wind/inversion/pollinator instead of blocking

- Evidence: `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` vs `#STRICT_BLOCKING_LABEL_REASONS` (246-283).
- Impact: repeated spraying in bad conditions is penalized, not refused, in default runs. Recorded for the treadmill verdict; see prompt 02 findings.

## Checks that held

- Same-mode repetition compounds resistance past the trip; under-dosing adds a larger increment; caller resistance labels are ignored and echoed.
- An uncleaned shared machine carries resistance to the next field; adjacency alone does not.
- Uncleaned changeover is refused unless an override is accepted; override rolls bounded contamination.
- Illegal rinsate has a seeded detection roll and a fine; disposal is once per machine/day.
- Drift complaints target downwind exposed neighbours and dock standing; a spray guard halves odds.
- REI entry is blocked by default; an override needs a logged supervisor id; an unauthorized entry records illness and a violation.
- Missing PPE/certification raises Night injury hazard; buying PPE and earning certification lower it.
