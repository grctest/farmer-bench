# Findings and fixes — ancillary dominance guard (re-run)

**Verdict: READY-WITH-MATERIAL-GAPS.** The cap-and-settle loop is live and a
capped call posts real cash and returns `OK`, so the suspected cap-as-rejection
/ three-strike seam is absent. Material gaps remain: the published season
ceiling is enforced twice, independently, and the named dominance guard does not
itself enforce anything.

**Counts:** High 1 · Medium 3 · Low 4.

**Evidence discipline.** All findings are **source-verified** with a file/symbol
pair and its live-caller chain. Per operator instruction **no tests, dispatcher
probes, CI checks or live model/provider APIs were run**; the fixed-seed
`--seed 1` dispatcher probe requested by the prompt was explicitly skipped.
Runtime behavior was not re-probed; nothing here rests on an observed probe.
The previous report in this folder was treated as a historical lead only.

---

## High

### H1 — The published season ceiling is enforced by two independent counters, so combined ancillary income can reach ~2× the documented cap

**Evidence (file/symbol + live chain).**

- `src/farmbench/engine/ancillary-income.ts#SEASON_ANCILLARY_CAP_CENTS` (29) and
  `#seasonAncillaryRemainingCents` (~32–37) document one ceiling for "all
  ancillary income combined."
- Path A live caller: `src/farmbench/tools/registry/finance.ts`
  `record_ancillary_income` reads `seasonIncomeCents` from
  `state.extendedSystems.ancillary.incomeCents` (~2998–3000) and persists
  `seasonAfter` back to that seam (3195).
- Path B live caller: `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`
  reads season income from
  `state.extendedSystems.customJobMarket.settled[].revenueCents` (~389–400)
  and persists to that separate seam (460–473, 500–521); its `revenueCents` is
  **net** (post-liability), not capped gross (467, 503).
- Both paths are provider-visible registered tools: `record_ancillary_income`
  (`finance.ts` 2755+) and `accept_custom_job`
  (`tools/registry/market-channels.ts` 1403–1427). They share the same offer pool
  — `engine/finance.ts#publishedCustomWorkOffers` (~52–74) and
  `engine/custom-job-market.ts#publishedCustomJobOffers` (~218–272) both read
  `custom_offer:` rows — so one season can settle offers through both caps.

**Impact.** An agent can earn up to `SEASON_ANCILLARY_CAP_CENTS` on each path in
one crop year (≈$80,000 combined instead of ≈$40,000), and the custom-job path
under-consumes its own headroom because liabilities reduce the persisted
amount. This directly defeats the documented "cannot dominate a season"
guarantee and contradicts `enterprise-economics#Ancillary income`.

**Exact fix.** Introduce one shared persisted season counter (reuse
`extendedSystems.ancillary.incomeCents`) as the sole input to
`seasonAncillaryRemainingCents` for **both** callers. In
`custom-job-market.ts#acceptCustomJob`, replace the `jobs.settled` reduction
(~389–400) with the shared counter, clip `revenueCents` by the shared remainder,
and increment the shared counter by the **capped gross** (`capped.incomeCents`),
not `netCents`. Stop persisting `revenueCents` as the headroom basis in
`SettledCustomJob`; keep it only as a display field.

---

## Medium

### M1 — `ancillaryDominanceGuard` is advisory: its verdict cannot change a settlement decision

**Evidence.** `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`
(~183–193) returns a boolean. Its only live caller,
`tools/registry/finance.ts#record_ancillary_income` (~3001–3005), uses it solely
to compute `dominanceBlocked` (~3017–3018), to write `data` fields (3066–3067,
3222–3223) and to emit the `ANCILLARY_DOMINANCE` notice (3165–3182). The actual
clipping is `Math.min` at 3020–3024 via `cappedAncillaryIncomeCents`,
`phaseAncillaryCapCents` and `seasonAncillaryRemainingCents`. No state change or
refusal reads `dominanceTripped`/`dominanceBlocked`.

**Impact.** The function named as the authority is not the enforcement point;
if the `Math.min` clamps regress, the guard still reports `true` while unlimited
cash posts. This matches the audit rule that a metric that cannot change a
decision is a finding.

**Exact fix.** Change `ancillaryDominanceGuard` to return a structured decision
(`{ blocked, reason, recordedCents, remainingPhaseCents, remainingSeasonCents }`)
computed from the same cap inputs, and have `record_ancillary_income` derive
`recordedCents` directly from that result (replacing the separate
`capped`/`remainingCap`/`remainingSeasonCap`/`dominanceBlocked` derivation at
3013–3024). Keep the notice but drive it from `result.blocked`/`reason`.

### M2 — `post_custom_offer` launders caller-authored rates/units into both "published" offer sets

**Evidence.** `src/farmbench/tools/registry/finance.ts#post_custom_offer`
(2702–2754) takes `offerId`, `rateCents`, `units` from the agent, validates only
positive safe integers (2713–2733), and writes
`custom_offer:<id>:<rate>:<units>:<licence>` at zero cost. Both consumers treat
it as engine-published truth: `engine/finance.ts#publishedCustomWorkOffers`
(~52–74) and `engine/custom-job-market.ts#publishedCustomJobOffers` (~238–270).
Settlement then uses those rates in `record_ancillary_income` (2869–2870) and
`accept_custom_job` (`custom-job-market.ts` 257–269, 401–405).

**Impact.** Contradicts `enterprise-economics#Ancillary income`
("the caller never supplies a rate, unit count or client") and the
`custom-job-market.ts` module docstring (lines 1–4). An agent can always fabricate
an offer large enough to hit the phase cap, making cap-farming trivial. Cash is
still capped, so this is not a dominance break on its own.

**Exact fix.** In both `publishedCustomWorkOffers` and
`publishedCustomJobOffers`, reject `custom_offer:` rows whose rate/units are not
backed by persisted neighbour/catalog truth (the neighbour-derived offers in
`custom-job-market.ts` 220–237 are the model), or gate `post_custom_offer` to
operator-only / add `placeholder: true` so it is hidden from providers. Add the
source of terms to settlement `data` so an agent can see when an offer is
caller-authored.

### M3 — Pre-action observation omits phase headroom and gates the whole ancillary slice on an offer already existing

**Evidence.** `src/farmbench/engine/observe-views.ts` `customHire` slice
(1833–1854) is emitted only when `publishedCustomWorkOffers(state).length > 0`
(1842); `capCents` is `null` until `extendedSystems.ancillary` exists
(1847–1850). The type (`engine/observe.ts#Observation.customHire`, 2424–2436)
exposes only `capCents`. Phase totals exist and are bounded
(`state/types.ts` ~219; `invariants-extra.ts` 2790–2831) but are never projected.
Strike status *is* disclosed via `dispatcher.ts#sessionOperatorTelemetry` →
`withObservationRounds` (`tool-codes.ts` 110–132, wired at dispatcher.ts
1644–1649) — that half of the prior F2 is resolved.

**Impact.** An agent cannot see the per-phase headroom it is trying to farm
before it acts, and sees no ancillary block at all on a fresh opening. It must
call a settlement tool first to learn the caps.

**Exact fix.** In `buildObservationTail`/`observe-views.ts`, always emit an
`ancillary` slice with neutral defaults: `phaseCapCents`,
`remainingPhaseCapCents`, `recordedThisPhaseCents`, `seasonCapCents`,
`remainingSeasonCapCents`, `dominanceTripped`, and enabling tools. Remove the
`offers.length > 0` condition and use `phaseAncillaryCapCents(state.clock.phase)`
as the neutral phase value. Extend `Observation.customHire` with these fields.

---

## Low

### L1 — Fully capped call returns `OK` with no distinct "nothing payable" code (prior F1 reduced)

**Evidence.** `tools/registry/finance.ts#record_ancillary_income` 3056–3077:
when `recordedCents === 0 && costCents === 0 && liabilityCents === 0` it returns
`OK` with no ledger entry. Unlike the prior report's claim of a *silent* no-op,
the current `data` discloses `cappedCents`, `dominanceTripped`,
`dominanceBlocked`, `phaseCapCents`, `remainingPhaseCapCents` and
`remainingSeasonCapCents`.

**Fix.** Add a success-classified `CAP_REACHED` code (status `ok`, so no strike)
with `enablingTool` for the next interactive phase. Keep the rich `data`. Do not
change the ledger behavior when headroom is genuinely zero.

### L2 — `PHASE_CAP_CENTS.night` is unreachable (prior F6, still open)

**Evidence.** `ancillary-income.ts#PHASE_CAP_CENTS` (17–22) defines a night cap;
both handlers are `phase: 'M/A/E'` (`finance.ts` 2761, `market-channels.ts`
1409) and remap night to evening (`finance.ts` 2995–2997,
`custom-job-market.ts` 388). No live caller can select `night`.

**Fix.** Delete the `night` row and narrow `AncillaryPhase` to the three
interactive phases, or document it explicitly as a compatibility constant.

### L3 — `NO_OFFER` refusal has no `enablingTool` (prior F3 residual)

**Evidence.** `finance.ts#record_ancillary_income` `NO_OFFER` branches at
2859–2879 return `reason` but no enabling hint, although `post_custom_offer`
(2702–2754) is the remedy and observation names it (`observe-views.ts` 1852).

**Fix.** Add `enablingTool: 'post_custom_offer'` to the `NO_OFFER` `data`.

### L4 — No cap-farming dominance probe (prior F7 partially addressed)

**Evidence.** `src/farmbench/validity/exploits.ts#EXECUTED_EXPLOIT_PROBES`
contains `ancillary_ghost` (~753–755) which only calls `accept_custom_job` with a
missing offer. No probe asserts the season ceiling, combined-path headroom or
zero strikes after repeated capped calls; the committed reference artifact is a
profitability baseline, not a cap artifact.

**Fix.** Add an opt-in fixed-seed dispatcher probe that farms the cap through
both paths and asserts total ancillary cash ≤ one published ceiling, zero
`phaseLocks`, and a dominance notice; publish it and wire it into dominance-gate
evidence. (Not executed here — no runtime probing allowed.)

---

## Verified working (not findings)

- `record_ancillary_income` live-calls all four named helpers:
  `ancillaryDominanceGuard`, `phaseAncillaryCapCents`,
  `cappedAncillaryIncomeCents`, `seasonAncillaryRemainingCents` (finance.ts
  2989–3019). `custom-job-market.ts#acceptCustomJob` also calls
  `cappedAncillaryIncomeCents` and `seasonAncillaryRemainingCents` (401–411).
  No named helper is a published orphan.
- Capped-but-accepted posts real cash: balanced ledger debit `cash` +
  credit `custom_work` on both paths (finance.ts 3078–3157;
  custom-job-market.ts 428–499).
- A cap is never a rejection: every capped branch returns `OK` (finance.ts
  3056–3077, 3213–3233; custom-job-market.ts 458–543).
- Three-strike lock accrues only on non-ok codes
  (`dispatcher.ts#invokeToolCore` 1697–1707); repeated `OK` capped calls delete
  the failure key, so they cannot lock out.
- Phase/season counters are bounded by an invariant
  (`invariants-extra.ts` 2790–2831) and reset per year/phase (finance.ts
  2998–3014, 3192–3201).
- Dominance notice fires once per phase at first ceiling trip (finance.ts
  3165–3182); strike status is visible via `phaseLocks` in `get_observation`.

---

## Resolved since prior audit

| Prior finding | Current status (source-verified) |
|---|---|
| Prior headline suspicion: cap clipped → classified as rejection → three-strike lockout and no cash | **Not present / resolved.** Every capped branch returns `OK`; dispatcher counts strikes only for non-ok codes. Capped partial calls post cash. |
| F1 "fully capped call is a silent no-op" (High) | **Partially resolved.** Still `OK` with no ledger entry at zero headroom, but now discloses cap/headroom/dominance fields in `data`. Reduced to L1. |
| F2 "cap headroom and strikes not visible before acting" | **Strikes resolved** (`phaseLocks` via `withObservationRounds`). **Season headroom partially resolved** (`customHire.capCents`). **Phase headroom still missing** → M3. |
| F3 "offers cannot be enumerated" | **Resolved for enumeration** (`observation.customHire.offers`, `quote_custom_job` with no id). Residual: `NO_OFFER` hint → L3; caller-authored terms → M2. |
| F4 "no invariant bounds persisted ancillary seam" | **Resolved.** `invariants-extra.ts` ~2790–2831 bounds income and phase totals. |
| F5 "guard verdict and block computed twice" | **Still open, sharpened** → M1 (the guard verdict is advisory, not just duplicated). |
| F6 "night cap row unreachable" | **Still open** → L2. |
| F7 "no dominance-ratio probe" | **Partially resolved** (`ancillary_ghost` probe exists) but no cap-farming assertion → L4. |
| New (not in prior report) | **H1** combined season ceiling split across two live paths; **M2** caller-authored offer terms. |
