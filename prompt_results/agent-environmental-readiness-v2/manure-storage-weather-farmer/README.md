# Manure-storage-weather farmer - environmental readiness audit

Fresh source-only audit of FarmBench through one narrow lens: physical pit, lagoon and
stockpile fill, winter-spread bans, overflow, haul export and finished-compost application
settle real cash and nutrient value.

- Prompt: `prompts/environmental-prompts/59-manure-storage-weather-farmer.md`
- Target: `prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/`
- Persona: an AI agent playing one 365-day season on a fixed seed through public tool calls.
- Evidence class: source-verified. No run, dispatcher probe or live provider was executed
  (`_rerun/RULES.md`); runtime behavior is **not re-probed**.

## Verdict

**Conditional.** Manure really is stored matter: facilities hold a persisted `levelKg`, the
Night finance pass fills them from the herd-pool delta, charges overflow fines and cures
compost with booked labour, applications draw the stored mass once, hauls mint an
already-settled lot the bulk sale retires without a second credit, and finished compost runs
through real setback/winter gates into the soil nutrient pool. The concerns are correctness
and reachability, not wiring: the state-issued winter variance has no writer (so the documented
exemption can never be obtained), `apply_manure` refuses stored manure when the herd pool is
empty, the winter/rain gates use raw regional weather instead of the regime-aware resolver,
compost application credits nitrogen twice, and the status action returns alert ids only.

Severity counts (this audit): Critical 0, High 0, Medium 7, Low 8 (15 findings).

## Deliverables

| File | Stage (prompt section 3) | Coverage |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation | capacity, freeboard, fill fraction, MMP cadence, turn-due |
| [stage-2-accrual-single-debit.md](stage-2-accrual-single-debit.md) | 2 Accrual and single debit | per-head baselines, herd-pool delta, one draw |
| [stage-3-night-effects.md](stage-3-night-effects.md) | 3 Night effects | overflow fine, compost cure labour |
| [stage-4-compost-gates.md](stage-4-compost-gates.md) | 4 Compost gates | setback/winter gates, state variance vs caller boolean |
| [stage-5-export.md](stage-5-export.md) | 5 Export | `haulManure` settled lot, bulk-sale retirement |
| [findings-and-fixes.md](findings-and-fixes.md) | - | severity-ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | - | source spot-checks and what was not re-probed |

## Method

Read the non-test `lat.md` docs and root `README.md`, then traced each stage from the public
tool entries (`manage_manure`, `apply_manure`, `sell_bulk_lot`) through the engine
(`manure-storage.ts`, `manure-application.ts`, `manure-management.ts`, `waste-system.ts`) to
the Night pass in `finance-system.ts`, separating **exposed**, **reachable** and
**functional**.

## Caveats

- No profit figure is claimed; the 365-day outcome is reasoned from source-visible prices and
  gates only.
- Line numbers can drift; findings name symbols.
