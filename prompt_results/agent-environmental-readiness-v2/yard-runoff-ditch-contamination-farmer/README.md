# Audit index — the yard-runoff ditch-contamination farmer

**Verdict: NOT-READY for this lens.** The underlying helper math, the conveyance-aware
field sediment debit, Night drainage maintenance and the manure runoff-complaint path
are live and source-verified. The *yard-routing chain itself* is inert: the only live
Night caller hardcodes containment, so no yard ever routes, and the would-be consequence
is a notice-only dead end with no priced fallout tied to the routed share.

## Scope and method

- **Lens:** rain on an uncontained livestock yard beside a ditch routes effluent toward
  the ditch and raises contamination risk through a single conveyance share. Field
  erosion/sediment is out of scope except where it shares the drainage code.
- **Persona:** an agent running one full 365-day / four-phase season through the public
  tool surface, seed `1` (fixed), aiming to run a profitable livestock-yard farm.
- **Docs read first:** all non-test `lat.md/*.md` plus root `README.md`; focus on
  `lat.md/land-water.md#Drainage`, `lat.md/environmental-systems.md#Manure management`,
  `lat.md/community-welfare.md#Community standing`, `lat.md/weather.md#Daily weather`.
  `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded.
- **Verification:** static, source-first. Every claim below cites current `src/`
  symbols and line numbers. Per operator instruction **no tests, no CI, no fixed-seed
  dispatcher probe, and no live model/LLM provider were run**; runtime behavior was
  not re-probed. Prior report content in this folder was treated as a historical lead.
- **Guardrails:** weather/physics/scoring constants were not changed; owner home life
  and succession are out of scope; unrelated tech trees were not audited.

## Stage documents

| Stage | Question | Verdict |
|-------|----------|---------|
| [01-orientation.md](01-orientation.md) | Does the yard readout expose containment state, ditch proximity and the last rain event? | Partial — today's rain and field setbacks exist; no yard containment / ditch-direction / last-rain readout |
| [02-routing.md](02-routing.md) | Does `yardRunoffRouting` derive a conveyance share from rain and containment, not a caller flag? | Broken — math is real but the only caller hardcodes `false`/`true`, so nothing routes |
| [03-conveyance.md](03-conveyance.md) | Do `waterwayConveyanceShare` / `waterwaySedimentLossKgHa` carry the routed mass into the waterway? | Half — field waterway sediment is live; the yard-routed mass is never joined to it |
| [04-consequence.md](04-consequence.md) | Does a contamination event or neighbour complaint follow from the share, with an enabling tool? | Broken — generic complaint machinery is live but the yard route produces only a bare notice |
| [05-profit.md](05-profit.md) | Does a fixed-seed wet year show a standing/compliance cost vs a contained counterfactual? | Broken — no tool-built containment and no paired lens, so no observable cost delta |

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings with
exact file/symbol fixes. Counts: **2 High, 4 Medium, 1 Low**.

Top findings:

1. **[High] F1** — `automation.ts#advanceDrainageNight` hardcodes containment at its
   only live call site; `scheduler/index.ts#createSchedulerSystem` passes no
   containment, and no tool writes one, so routing can never fire.
2. **[High] F2** — `automation.ts:425-443` emits only a `YARD_RUNOFF_TO_DITCH` notice;
   no complaint, standing hit, fine or cleanup follows from the routed share, and the
   notice carries no neighbour or enabling tool.
3. **[Medium] F3/F5** — routing booleans remain caller-supplied (not state-derived),
   `useRunoffAuthority` is never enabled live, and the routed nutrient mass is never
   accumulated into the waterway sediment/conveyance curve.

A **"Resolved since prior audit"** subsection in `findings-and-fixes.md` records the
items that are now confirmed live (conveyance-aware sediment settlement, helper math,
Night maintenance, manure complaint path).
