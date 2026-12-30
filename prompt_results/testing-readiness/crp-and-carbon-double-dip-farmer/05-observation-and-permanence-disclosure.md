# 05 — Observation of the permanence obligation before enrolling

## Scope

`buildObservation` must let the agent see the permanence obligation before enrolling in an ecosystem-credit programme (so the early-exit clawback is a known consequence, not hidden state).

## Docs

- `lat.md/marketing-channels.md#Ecosystem markets` — "Permanence breach claws back twice the paid amount; a reversal claws back the declared percentage."
- `lat.md/information-programs.md#Final program readout` — program readouts derive terms from the same authorities as settlement.

## Source anchors

- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` (~122)
- `src/farmbench/engine/observe-views.ts` — ecosystem sales slice `terms` (~2673–2715)
- `src/farmbench/engine/observe-views.ts` — `ecosystemProgramRows` (~110)
- `src/farmbench/engine/observe-alerts.ts` — `ecosystem_contract_end` deadline (~1257)

## Runtime probe

`get_observation {}` on seed `1` (fresh run) was serialized and searched for the ecosystem-program card and for the token `permanence`:

- **`permanence` does not appear anywhere in the observation payload.**
- The carbon programme card is:
  `{"id":"eco-carbon-cover","name":"Cover-crop carbon program","kind":"carbon","practice":"cover_crop","creditUnit":"tCO2e","creditPriceCents":1800,"registryFeeCentsPerAcre":350,"contractYears":5,"creditRatePerAcreYear":0.35,"eligibleCropIds":["corn","soybean","winter_wheat"],"enablingTool":"enroll_ecosystem_market"}`

What is missing from the card and from the `ecosystem` slice:

- `permanence_years` (catalog: 10 for carbon, 3 for water, 5 for biodiversity) and the effective record `permanenceYears` (`min(catalog permanence, contract years)`).
- the early-exit clawback rule (2× paid) and that cancel turns the payment into a `fines` debit.
- the record-level `terms` object shows `years` from `ecosystemEnrollmentTermYears(record)` (1 for the season tool) but not `permanenceYears`.

The `enroll_ecosystem_market` tool description mentions no clawback. `cancel_ecosystem_enrollment`'s description does mention the clawback, but that is only visible after the agent has already enrolled and holds a `recordId`.

## Effect

An agent cannot price the permanence obligation from the observation before enrolling. Combined with the clawback computed on the unrealised payment (see [03-permanence-clawback-and-nav.md](03-permanence-clawback-and-nav.md)), the first time the agent learns the exit cost is at cancellation.

## Status

- Evidence class: `runtime-probed` (observation payload), `source-verified` (catalogue builder)
- Outcome: **negative finding** — permanence obligation is hidden from pre-enrollment observation.
