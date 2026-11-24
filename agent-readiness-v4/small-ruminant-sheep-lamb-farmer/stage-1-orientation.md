# Stage 1 — Orientation (v4)

**Works.** `get_herd_status`, `get_species_status`, `get_welfare_report` and predator alerts are registered. Observation now projects `healthPct`, `avgWeightKg`, `breeding`, `calvingDue`, `withdrawalTicks` and a `wool` opportunity; a sheep `lamb` lever is still absent. `get_observation` opportunities widened from four to eight in a later pass (`src/farmbench/engine/observe.ts:10`), improving general discoverability.

**Still-open.** `careStatus` reasons remain `feed|water|bedding|vet|inspection` (`src/farmbench/engine/care.ts`), sheep alerts carry no `enablingTool` (`src/farmbench/tools/registry/species-husbandry.ts`, `herd-work.ts`), and hoof/shear/drench due dates are not surfaced as care-due reasons (F11). There is no day-1 starvation warning despite N3.

**Fix.** Extend care status with sheep chores, return alert objects with `enablingTool`, and add a `lamb` opportunity keyed to `process_livestock`. Source-verified, runtime not re-probed.
