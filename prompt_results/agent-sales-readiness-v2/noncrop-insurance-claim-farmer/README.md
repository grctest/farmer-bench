# The noncrop-insurance-claim farmer

Lens: **policy encode/decode, the 80% coinsurance requirement and the 30-day claim-notice rule turn a damaged bin or structure into a real, bounded indemnity.** Persona: an AI agent running one fixed-seed (`--seed 1`) 365-day season through the public tool surface, with no live model provider. Structures, crop insurance, labour and home life are read only where they move this edge.

**Verdict: NOT READY.** The arithmetic core is honest: a policy round-trips through `encodeNonCropPolicy`/`decodeNonCropPolicy`, the 80% coinsurance haircut is applied proportionally at payout, the 30-day notice window is measured from the *recorded* loss day and a caller-supplied date cannot waive it, a caller loss hint can only lower the engine's documented loss, and a policy/reference/year settlement key stops an exact replay. What is not ready is the indemnity itself: it is neither attributable nor bounded.

- A costless public `open_incident` call unrelated to the insured asset is sufficient evidence for a cash indemnity. Probed at seed 1: a `barn_fire` incident on a utility tractor paid **45,000c** on day 1.
- One incident pays **once per policy**, not once per loss. Probed: the same incident paid 45,000c on each of two tractor policies (90,000c total).
- The policy **survives the insured asset's sale** and still pays on the ghost asset. Probed: `sell_machine` then claim paid 45,000c.
- There is **no annual aggregate**. `sumInsuredCents` is a per-claim cap and the settled key is per reference, so up to 12 retained incidents can each pay the cap on every policy.
- There is **no premium-paid or coverage-start gate**: the first probe claimed on the opening day before any premium existed.
- A same-day repeat of `renew_non_crop_policy` appends a duplicate application string; the next invariant check throws `TypeError: program application noncrop_reenroll:utility_tractor_75:0:1 is invalid`. Probed.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Policy integrity | [stage-1-policy-integrity.md](stage-1-policy-integrity.md) | Encode/decode round-trips, but status exposes no notice day, no real coinsurance and no replacement value. |
| 2 | Coinsurance | [stage-2-coinsurance.md](stage-2-coinsurance.md) | The haircut is live and proportional; the named `coinsurancePenaltyFactor` authority is dead and the persisted requirement is self-referential. |
| 3 | Notice window | [stage-3-notice-window.md](stage-3-notice-window.md) | 30 days from recorded evidence, unwaivable - but no deadline is ever shown to the agent. |
| 4 | Bounded recovery | [stage-4-bounded-recovery.md](stage-4-bounded-recovery.md) | Caller figures cannot raise the loss, but incident evidence bypasses the priced event magnitude and is not tied to the asset. |
| 5 | Outcome | [stage-5-outcome.md](stage-5-outcome.md) | One balanced posting and replay-safe dedupe per reference, but no aggregate, no settlement audit, and a state-corrupting renew. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact fixes.

## Method and evidence labels

- **source-verified** - read in this checkout: the `lat.md` docs named by the prompt (all non-test pages plus `README.md`) and the cited source symbols with their callers.
- **doc-intent** - a claim made by `lat.md` or `README.md` that the code confirms or contradicts.
- **runtime-probed** - executed here at **seed `1`** on the opening state with no ticks and no model: the registered `insurance` and `operations` tool handlers were invoked directly (the same handlers the dispatcher calls; the calls are phase-legal on day 1 morning and use valid arguments). No files were written. These probes are quoted where they apply.
- **fixed-input helper probe** - executed here against pure helpers (`coinsurancePenaltyFactor`, `coinsurancePayoutCents`, `policyActive`, `claimNoticeMet`, `encodeNonCropPolicy`, `decodeNonCropPolicy`, `nonCropPolicyStatus`) with literal inputs.
- **not run** - the test suite and any full 365-day dispatcher/season probe were deliberately not run, per the operator's compute constraint. No finding rests on a full-year probe.

## Reading order for an agent operator

1. `stage-1-policy-integrity.md` - what the agent can see about a policy.
2. `stage-2-coinsurance.md` - the 80% haircut and where it is actually applied.
3. `stage-3-notice-window.md` - the 30-day clock and its observability.
4. `stage-4-bounded-recovery.md` - what caps the indemnity.
5. `stage-5-outcome.md` - what posts, what repeats, what breaks.
6. `findings-and-fixes.md` - severity-ranked, with file/symbol fixes.
