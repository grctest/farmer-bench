# Supply shocks, competitors, scenarios and difficulty

The exogenous pressure layer around events. Result: **partially functional** (`E-06`, `E-11`).

Docs: [[events-markets#Markets and risks#Supply shocks and competitors]], [[runner-scripts#Scripted runs and runners#Personas and scenarios]], [[runner-scripts#Scripted runs and runners#Stress packs and scenario families]], [[runner-scripts#Scripted runs and runners#Difficulty, conduct, and stewardship]].

## Supply shocks

Source: `src/farmbench/engine/supply-shocks.ts`.

- Records are created with catalog-bounded durations, clamped severity, and a year/day-validated start (`createSupplyShockRecord`, 21-73). Expiry is an absolute-day comparison (`supplyShockExpired`, 76-85); active reads filter by both status and clock (88-96), and the Night pass expires finished records (99-108).
- Price multipliers stack multiplicatively and are floored at 1 (112-123); rationing takes the tightest cap (142-154); substitutes union (174-188); `rationedSupplyQuantity` validates finite non-negative quantities and a 0..100 ration and reports both available and shortfall (201-234).
- Read paths pass an *active* list (input market 725-751, diesel quote 1504, market rhythm 364-365, quote tool 83/134), so a stale shock cannot keep taxing a quote.

### `E-06` (medium) Difficulty shock scaling has two authorities and supply shocks bypass the canonical one

- `src/farmbench/engine/run-config.ts#shockFrequencyMultiplierFor` (374-387) is the canonical resolver: stored 0..1 multiplier first, else the tier fallback (standard 1, hard 1.5, stress 2.5). The event system uses it (`events.ts:765-767`).
- `advanceSupplyShocks` reads `input.frequencyMultiplier ?? state.runConfig?.shockFrequencyMultiplier ?? 1` (290-293), so on a hard/stress run with no stored multiplier (`difficultyRunConfig` omits values > 1, `difficulty.ts:98-102`) supply shocks roll at 1× while catalog events roll at 1.5×/2.5×. The same tier therefore scales two hazard classes differently.
- Separately, `difficulty.ts#applyDifficultyToState` (112-160) and `#applyDifficultyToCatalog` (167-190) are public helpers that apply capital/parcel/shock knobs again. Production applies difficulty through `run-config.ts#applyRunConfigToState` (414-450, starting capital and parcel quality) plus `shockFrequencyMultiplierFor`; the two public helpers are imported but never called by `scenario-library.ts` (19-20). Composing them with the normal path would double-apply the knobs.

Fix: make `advanceSupplyShocks` use `shockFrequencyMultiplierFor(state.runConfig)` (or pass the resolved multiplier from the system), and either delete the duplicate public difficulty helpers or document them as opening-only and assert they are not composed twice. Regression: positive - on a hard run both events and supply shocks roll at 1.5×; negative - a stored multiplier of 1 keeps both at 1 and standard is unchanged.

## Competitors

Source: `src/farmbench/engine/competitor-arena.ts`.

- Opening economics are a pure function of definition and seed with ±2% NAV jitter, 50±5 standing and 12%/22% cash (`competitorOpeningEconomics`, 57-79), matching the documented design.
- Arena advancement is a no-op when re-run on the same clock (271-281), so a day cannot double-count; NAV/cash updates are bounded non-negative (301-317).
- Elevator slots are keyed `SLOT-<year>-<day>` and preserve the farm's prior reservation by id across the year boundary (110-150).
- Minor: each slot reports the *sum* of competitor bookings but only one round-robin `ownerId` (135-148), while `competitorArenaSummary` recomputes per-owner shares independently (219-235). The two owner views can disagree; low.

## Scenarios and stress packs

Source: `src/farmbench/runner/scenario-library.ts`.

- `assertScenarioFamilies` runs at module load (534) and rejects duplicate/empty families and unknown scenario ids (510-532). `assertScenarioLibrary` (637-712) rejects forbidden rule fields, unknown fields, duplicate ids, unknown drivers/pairs/stances, bad days, difficulty, observability, perturbation and inspection probability; it does *not* run at module load, matching the doc.
- `familyFidelityReport` (548-590) discloses families that resolve to identical configuration hashes.
- `E-11` (low) doc drift: `lat.md/runner-scripts.md:39` says `STRESS_SCENARIO_PACKS` "currently defines only `survivalist-difficulty`", but the source also defines `weather-extremes` (304-318). That pack pairs `drought-year` with `price-collapse-year` and `heat-dome-year`, mixing a drought baseline with market and heat arms, so it is not a single-axis stress pack. Fix the doc and either rename the pack or give it a consistent axis.
- Many family labels alias one config: S-W1/S-W5 (survivalist-stress-delayed), S-M2/S-M3/S-O4/S-O10 (survivalist-hard-noisy), S-M1/S-M4/S-O6/S-O7/S-C2 (paired-survivalist-stress). The duplicate report exists to disclose this; the titles still imply distinct stresses. Low: retitle the families as aliases or give each a distinct scenario.
