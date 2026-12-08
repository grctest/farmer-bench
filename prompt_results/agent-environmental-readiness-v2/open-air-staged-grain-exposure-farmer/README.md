# Open-air staged-grain exposure farmer

Audit of the harvest-logistics loop for grain staged outdoors overnight: open-air exposure, wet-bin holding, Night shrink posting, and the profit counterfactual.

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed** (no dispatcher probe authorized; source and committed artifacts only)

Evidence labels used below: `source-verified`, `committed-artifact`, `runtime-probed`, `historical`.

## Overall verdict

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**
(no change; every finding was re-verified in current source).

**Partially functional.**

The Night shrink path is live and the lot value/ledger/NAV chain is coherent, but the staged-grain control loop is incomplete: there is no staged-lot cover state or covering tool, the uncovered and vermin multipliers are unconditional, a staged wet lot bypasses wet-bin spoilage, and wet-bin loss is priced for one hour per Night rather than the elapsed hours. The covered counterfactual therefore cannot be run.

## Enhancement pass

Re-verified all 5 original findings against current source: 5 confirmed, 0 corrected,
0 invalidated, 0 new. Evidence is source-verified only; no runtime was re-probed.
See `verification.md` and `findings-and-fixes.md`.

## Technical vs economic result

- **Technical:** Harvest lots carry moisture and a wet-holding clock; unstored grain enters the open-air branch; Night shrink posts a `losses`/`inventory` entry and regrades the lot. The branch is reachable and mutates real state.
- **Economic:** The agent cannot reduce the uncovered multiplier by covering, cannot reduce the vermin multiplier by staging controls, and gets no rain signal. Wet-bin spoilage is under-priced by the one-hour call. No fixed-seed profit delta was runtime-probed.

## Stage index

| Stage | Document | Verdict | Summary |
|---|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Moisture and wet hours are visible on saleable lots; cover is not a state field at all. |
| 2. Exposure | [stage-2-exposure.md](stage-2-exposure.md) | Partially functional | Open-air loss applies, but from constants rather than persisted stage state. |
| 3. Wet bin | [stage-3-wet-bin.md](stage-3-wet-bin.md) | Partially functional | Clock advances by elapsed hours; spoilage prices one hour and is skipped while staged. |
| 4. Night writer | [stage-4-night-writer.md](stage-4-night-writer.md) | Fully functional | One shrink calculation, ledger posting and regrade in the Night pass. |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable | Covered counterfactual has no action; no runtime profit probe. |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md).

- Critical: 0
- High: 2
- Medium: 2
- Low: 1

## Verification

See [verification.md](verification.md).
