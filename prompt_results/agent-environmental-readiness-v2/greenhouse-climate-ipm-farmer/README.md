# Greenhouse climate + under-cover IPM audit

Prompt: `prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md`.
Lens: a protected structure's vent/heat/closed modes integrate outside weather into humidity, disease pressure, beneficial releases and nightly energy cash.

## Overall verdict

**Partially functional.** The seam is live end to end: a protected field can be enabled, modes and setpoints are persisted, the shared Night pass blends outside relative humidity, drifts humidity past the 78% mould threshold, accrues degree-hours, charges mode-scaled energy, prunes/expires beneficial releases, and raises controller/pest/scout alerts. Settlement reads the stored seam (not caller arguments) and applies a humidity/degree-hour disease factor to crop quality. The IPM release path is paid, gated on crop/pest compatibility and record capacity.

It is not fully functional because:

- a climate-managed structure is charged **twice** per night (base `energyCentsPerNight` from the automation pass plus the mode-scaled climate energy);
- energy charges **fail open** (silently free) when cash is short, and the unrepaired-fault residual debit is skipped for the same reason;
- status/field reads do not expose the **energy rate**, so the agent cannot budget the dominant nightly cost;
- a beneficial release does not reduce sticky-card pest pressure or clear the pest alert, and heat nights **increase** disease pressure, so heat mode is the most expensive and least favourable mode.

## Enhancement pass (enh-006)

Verdict: **Partially functional -> Partially functional** (unchanged). All eleven
findings were re-derived in current source; the fail-open finding was corrected
(the fault-residual path does post its notice - only the debit is skipped), and
one new Low finding was added: scouting reuses the fail-open energy helper and
still consumes the 3-day cooldown when it charges nothing. Counts: 10 confirmed,
1 corrected, 0 invalidated, 1 new. Runtime not re-probed (seed 42, current
ruleset, "standard diversified farm", 365 days).

## Technical vs economic result

- **Technical:** loop executes and persists; observation and alerts exist; recovery paths (service, disable, scouting) exist. Functional with the defects above.
- **Economic:** questionable. The structure's 1.35x yield multiplier (`PROTECTED_STRUCTURES.greenhouse.yieldMultiplier`) is granted by the structure alone; the climate loop adds no modelled yield upside. Nightly cash is 900c base + 400/2,400/800c climate (x1..2 weather factor) = roughly 1,300c (vent) to 3,300c+ (heat) per night on one covered acre, i.e. $4,745 to $12,000+ per year. Heat mode is dominated: it costs the most and raises the settlement disease factor via warm degree-hours.

## Document index

- [stage-1-orientation.md](stage-1-orientation.md) - status exposes mode, humidity, fault, energy rate?
- [stage-2-mode-changes.md](stage-2-mode-changes.md) - opt-in and mode mutation, Night energy charge, owner-only farms.
- [stage-3-night-integration.md](stage-3-night-integration.md) - outside RH blend, humidity drift past 78%.
- [stage-4-scouting-release.md](stage-4-scouting-release.md) - noisy scouting, suppression, high-count alert.
- [stage-5-heat-carry.md](stage-5-heat-carry.md) - degree-hours to quality, forged argument handling.
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) - what was checked, how, and what could not be verified.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe is authorized; runtime is **not re-probed**. Every claim below is source-verified (file:line) or a static arithmetic consequence of the source constants.
