# Prompt: The seasonal-predation farmer

Audit report for `prompts/environmental-prompts/30-seasonal-predation-farmer.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-28, with fixed-seed engine/tool probes.

## Verdict

**Works — all 12 findings (2 High, 6 Medium, 4 Low) are implemented and verified against the current `src/` tree.** The predation seam, seasonal bands, barn-hygiene loop, nightly kill/injury settlement and disease-introduction multiplier are live on every Night; the economic incentive now rewards guarding on the default flock, confinement/proofing reduce the same probability the Night draw settles, one probability-band authority serves all agent reads, the night draw is phase/day-aligned with the observation prediction, realized losses are attributed in observation and status, the event cap trims instead of freezing, unregistered herds and seasonal risk are discoverable, and the counterfactual lens plays the real 365-night predation seam.

- Works end-to-end in probes and targeted tests: `registerPredation` → seasonal `predationRisk` → priced per-head controls → `checkBarnHygiene` → `advancePredationNight` kill/injury settlement with `death` movements and ledger write-offs, and the hygiene → `predationIntroductionMultiplier` → `advanceHerdDisease` link.
- Fixed: guarding now returns a positive NAV delta on seed 1 (+640c over an unguarded year); confined/barn housing cuts risk to a 10% residual and `predatorProofed` removes it; `get_herd_status` and `get_observation` publish the same `predationRiskBand`; observation exposes `predationLossCents`, `realizedLossCents`, rolling 7/30-day windows, `predationIntroductionMultiplier` and annual disease risk; 24-event history trims rather than freezing; seasonal risk alerts and register hints surface unregistered herds; `fox_raid`/`wildlife` warnings name actionable tools; kill head scales with herd size; the hygiene→disease multiplier is material and visible.
- Anchor/evidence details and the implementation table are in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 18 checked, 0 missing |
| Cited source files | 15 checked, 0 missing |
| lat.md references | 6 files + anchors, 0 unresolved |
| Runtime probes executed | 8 fixed-seed probes (`/tmp/probe*.ts`) |
| Highest-severity findings | 2 High (control economics inverted; confinement does not lower predation), 1 Medium contradictory risk bands |

## Report contents

- [01-orientation.md](01-orientation.md) — can the agent see the calendar, predator band, exposure and enrolment state?
- [02-seasonal-risk.md](02-seasonal-risk.md) — `PREDATOR_PROFILES`, `predationRisk`, risk bands, `daysToPeak`
- [03-introductions.md](03-introductions.md) — `predationIntroductionMultiplier`, disease, `fox_raid`/`wildlife` event flags
- [04-housing-hygiene.md](04-housing-hygiene.md) — `checkBarnHygiene`, night shelter, `predatorProofed`, hygiene loop
- [05-nightly-losses.md](05-nightly-losses.md) — `advancePredationNight`, movement ledger, disposal gate, event cap
- [06-observation.md](06-observation.md) — risk bands, alerts and recovery readouts before/after losses
- [07-profit.md](07-profit.md) — fixed-seed guarding vs exposure economics and the lens counterfactual
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol-level fixes
- [verification.md](verification.md) — evidence classes, anchor table and probe transcripts

## Method

- Evidence classes used: `source-verified` (anchor resolution and code-path reads) and `runtime-probed` (fixed-seed Bun engine/tool probes below).
- Probes ran against `createRun` + the dispatcher tool registry, no live model provider was invoked, seed `1` throughout.
- Probes: risk phase/day divergence, confinement vs range risk, controlled 365-day predation loop, hygiene + alert lifecycle, `fox_raid` flag and `predatorProofed`, `get_herd_status` vs observation risk band, 3-year event-cap freeze, and tool-path register/install/dispose.
- `prior/` and `probes/` did not exist in this report folder and were not created; only the report markdown files were written. `src/`, tests, catalogs, config and `lat.md/` were untouched.
