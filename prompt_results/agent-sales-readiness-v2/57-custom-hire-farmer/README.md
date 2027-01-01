# The custom-hire farmer — agentic readiness audit

Audit of FarmBench under the ancillary-service margin, phase-cap, late-liability,
standing-hit and offer-gate lens: `prompts/sales-prompts/57-custom-hire-farmer.md`.
Re-derived from the current tree on 2026-12-30 with a fixed-seed (`--seed 1`)
dispatcher probe.

## Verdict

**Ready — all originally flagged defects are now implemented and verified
(2026-12-31).** The same-day replay seam is closed (one harvest order settles
exactly once), `customWorkMarginCents` is live on a published cost basis with
caller cost args refused, `buildObservation` publishes neighbour offers, phase
caps, licence state, deadlines and field ids, the two settlement paths agree on
late-liability clipping and on-time standing, the dominance guard gates both
paths, posted offers persist their deadline and client, quote preflight
publishes liability and headroom, and the unreachable night cap is retired.
Implementation evidence is in `findings-and-fixes.md#Implementation status` and
`probes/probe-custom-hire-loop.seed1.v2.out`.

The original audit verdict (2026-12-30) is preserved below for the record.

### Original audit verdict (2026-12-30)

**Conditionally ready — the loop is live end-to-end, but it leaks value through
one high-severity replay seam and leaves one documented margin helper dead.**

The custom-hire loop is genuinely reachable and settles real state through the
public dispatcher: offers can be posted (`post_custom_offer`) or quoted from the
engine (`quote_custom_job`), settlements reject caller-supplied price/units
(`NO_OFFER` / `ignoredArgs`), phase caps (`6000 / 9000 / 4500` cents) and the
season ceiling (`4 000 000` cents) truncate recorded income at settlement, late
work debits `losses`/cash and docks both contractor reputation and neighbour
standing, and accepted neighbour jobs create work orders and cash legs. It is
not fully agent-ready because:

1. one completed harvest work order can be settled again in each phase of the
   same day (up to 19 500 cents from a single work order) before the next-day
   `ALREADY_SETTLED` gate closes it (`findings-and-fixes.md` F57-01);
2. `customWorkMarginCents` has no live caller and the live margin is computed
   from caller-supplied costs (F57-02);
3. `buildObservation` hides the neighbour-authored custom offers, phase caps,
   licence state and deadlines (F57-04);
4. the two settlement paths disagree on late-liability clipping and on
   on-time standing (F57-06, F57-07).

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Symbol, export, live caller chain read in `src/farmbench/**` |
| `runtime-probed` | Observed through the real dispatcher on `seed: '1'` |

Probe: `probes/probe-custom-hire-loop.seed1.ts` → `probes/probe-custom-hire-loop.seed1.out`
(`get_observation`, `quote_custom_job`, `post_custom_offer`, `record_ancillary_income`,
`accept_custom_job`; no 365-day tick loop was run — see Stage 8 for the envelope
derivation and the deferred coverage note).

## Stage index

_Stage results below are the original audit (2026-12-30); every defect they
flag is now implemented and verified — see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status)._

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Orientation (`buildObservation`) | **Partial** — posted offers only, no neighbour offers / phase caps / licence | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Offer gate (`post_custom_offer`) | **Works** with duplicate-`offerId` ambiguity | [stage-2-offer-gate.md](stage-2-offer-gate.md) |
| 3 | Margin (`customWorkMarginCents`) | **Broken/advisory** — no live caller, caller-supplied costs | [stage-3-margin.md](stage-3-margin.md) |
| 4 | Phase caps (`cappedAncillaryIncomeCents`) | **Works** at settlement (plus season clamp) | [stage-4-phase-caps.md](stage-4-phase-caps.md) |
| 5 | Late liability (`customWorkLateLiabilityCents`) | **Works** in both paths, asymmetric clip in `accept_custom_job` | [stage-5-late-liability.md](stage-5-late-liability.md) |
| 6 | Standing (`customWorkStandingHit`, `ancillaryDominanceGuard`) | **Partial** — negative moves live, positive missing on ancillary path, dominance reporting-only | [stage-6-standing.md](stage-6-standing.md) |
| 7 | Settlement ticket (`record_ancillary_income`) | **Works** — engine quote authoritative, caller price/units ignored/rejected | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) |
| 8 | Settlement evidence (season) | **Partial** — real cash/ledger/standing + cap envelope; same-day replay hole | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
Anchor / claim verification: [verification.md](verification.md).

## Scope

Lens: whether custom-hire/ancillary income is exposed, reachable, observable and
correctly settled. Home life, succession, general labour hiring, machinery repair
and crop work are out of scope except where the custom-hire sale directly touches
them (contractor crew capacity, harvest work evidence).
