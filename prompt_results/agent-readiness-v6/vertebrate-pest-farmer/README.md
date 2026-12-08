# Vertebrate-pest farmer audit

Audit of the wildlife-damage exclusion seam: scout vertebrate pressure, install matched controls, watch efficacy decay and re-install before stage-weighted damage compounds.

## Overall verdict

**Partially functional -> Partially functional (unchanged).**

- **Technical support:** `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` are registered and wired to a seeded, field-addressed wildlife model. Controls are paid, target-matched, capped, decayed and expiring; damage reaches the agronomy quality product; high observed pressure raises alerts and can produce neighbour crop-damage complaints.
- **Economic result:** not established. Scouting is the opt-in that activates hidden-pressure damage even when no control is bought, and neighbour complaints do not account for installed controls. No runtime result exists to prove profitability.

## Evidence setup

- Seed: **42**
- Ruleset: **current ruleset** (`realism_v1` per docs)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed**. No dispatcher probe was authorized.

## Document index

| File | Scope |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Status, field status and observation |
| [stage-2-scouting.md](stage-2-scouting.md) | `scout_wildlife` and the optional seam |
| [stage-3-controls.md](stage-3-controls.md) | Control catalogue and targets |
| [stage-4-installation.md](stage-4-installation.md) | `install_wildlife_control` |
| [stage-5-efficacy.md](stage-5-efficacy.md) | Decay, stage-weighted damage and yield |
| [stage-6-alerts-and-standing.md](stage-6-alerts-and-standing.md) | Alerts, stale reads and complaints |
| [stage-7-profit.md](stage-7-profit.md) | Protected vs unprotected, repeat cycles, NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings and exact fixes |
| [verification.md](verification.md) | What was and was not verified |

## Current-note reconciliation

- `M-62-2` is resolved at its current owner: `wildlifeTreatmentDecision` returns threshold, preventable loss and net benefit; `get_wildlife_status` publishes them; `freshWildlifeObservation` backs the stale status read; `WILDLIFE_CONTROLS` is published. Correction from this pass: `install_wildlife_control` does **not** accept `enforcePayback` - the schema advertises it but the handler reads only `advisoryOnly` (NEW-02).
- `M-62-1` remains: a paid scouting observation activates the hidden seeded damage model for that field, and the hidden pressure that drives the loss is not exposed (only a noisy estimate is).

## Enhancement pass

Re-verified all three original findings against current source: 2 confirmed, 0 corrected, 1 invalidated (IC-62-3), 2 new (NEW-01 Low, NEW-02 Medium). The overall verdict is unchanged; see [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
