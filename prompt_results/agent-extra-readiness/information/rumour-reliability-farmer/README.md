# Rumour-reliability farmer

Lens: rumours carry a usable trust signal and event knowledge flags actually change decisions.

## Overall verdict

**Partially functional.** Rumours are generated deterministically and delivered in the observation with a per-tag reliability band, and knowledge flags are persisted and do reach a live consumer. The trust signal is weaker than advertised (`evidenceStrength` is a raw uniform draw, not a calibrated truth rate), and knowledge flags only tighten advice-observation fidelity; they never change a "relevant risk rate" or a work order despite the `attend_event` description. Evidence is source-verified only; the fixed-seed season was not re-probed.

- Technical result: rumour generation, reliability metadata, event attendance and flag persistence are live; flag effect is narrow and misdescribed.
- Economic result: attending an event costs cash and owner hours; its payoff is limited to advice noise. Not re-probed at runtime.
- Enhanced verdict: Partially functional -> **Partially functional** (unchanged). Enhancement pass: 3 confirmed, 1 corrected, 0 invalidated, 0 new. F4 was corrected (`rumourTruthRate` has one caller, `info-network.ts:236`; `:295` is `rumourReliability`); the F1/F2/F3 fixes were flagged as incomplete.

## Stage index

1. [Orientation](./stage-1-orientation.md)
2. [Seeded generation](./stage-2-seeded-generation.md)
3. [Trust signal](./stage-3-trust-signal.md)
4. [Tool exposure](./stage-4-tool-exposure.md)
5. [Event flags](./stage-5-event-flags.md)
6. [Flag effect](./stage-6-flag-effect.md)
7. [Decision and settlement](./stage-7-decision-and-settlement.md)
8. [Evidence and settlement](./stage-8-evidence-and-settlement.md)

Plus [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
