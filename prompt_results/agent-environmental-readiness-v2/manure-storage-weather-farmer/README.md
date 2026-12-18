# Manure storage weather — agent-readiness audit

Lens: physical pit, lagoon and stockpile fill, winter-spread bans, overflow, haul export and
finished-compost application settle real cash and nutrient value. Persona: an AI agent running one
fixed-seed 365-day season through the public tool surface (no live model provider).

This is a **post-remediation re-audit** of the same lens: every claim in the prompt's
"Current implementation notes (post-remediation)" was re-checked against current `src/`, and every
finding from the previous audit was re-dispositioned. The old report was stale in both directions:
some gaps are fixed (status fields, even fill split, weather seed) while others remain and new ones
were introduced by the fixes (snow cover that can never reach its own threshold, a variance seam
with no writer).

**Verdict: READY-WITH-GAPS (1 High).** Storage is simulated as stored matter on the Night pass with
headroom-proportional fill, once-per-facility overflow fines, mass-conserving draws, catalog-priced
haul and gated compost settlement. The winter-spread rule is only half reachable (the snow-covered
ban can never fire), its state-issued variance has no producer, compost curing ignores weather, and
the alert surface still returns ids without their messages. No Critical finding.

Counts: 0 of the previous 5 findings fully resolved, 2 partially resolved, 3 still present, 18 new
(1 High, 7 Medium, 10 Low). With the carried findings that is 23 open items: 1 High, 10 Medium,
12 Low. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Capacity, freeboard, fill, MMP cadence and turn-due now published; alerts still id-only and absent from observation. |
| 2 | Accrual and single debit | [02-accrual-and-single-debit.md](02-accrual-and-single-debit.md) | Herd-pool delta fills; synchronous applies are not re-debited; the species estimate drifts for feedlot and the Night drawdown is dead code. |
| 3 | Night effects | [03-night-effects.md](03-night-effects.md) | Proportional fill, once-per-facility overflow fine, cure with cash labour; compost curing is weather-blind and overflow mass is destroyed. |
| 4 | Compost gates | [04-compost-gates.md](04-compost-gates.md) | Setback and state-only variance gates; snow-covered ban unreachable, variance has no writer, apply result is discarded. |
| 5 | Export | [05-export.md](05-export.md) | Catalog-priced haul; settled lot retired without a second credit; freight is caller-chosen and there is no delivery lag. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact fixes.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none; this was a static audit with no tests, check chain or
365-day season run**); **historical** = CHANGELOG/lat.md past change.
