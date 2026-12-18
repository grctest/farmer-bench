# Stage 8 — Evidence and settlement

**Question:** does threshold-driven treatment change yield and cash, not just a notice?

**Stage verdict: PARTIAL.** Settlement is real (yield and cash both move), but there is no committed counterfactual making the wildlife decision's value observable, and the agent is advised to buy information that self-activates the damage it then pays to suppress.

## Design intent

`lat.md/precision-agronomy.md#Vertebrate pests` (75–77): hidden pressure feeds `fieldPestQuality` as an optional trailing factor; controls charge the ledger and decay; the observation publishes a bird-exposure projection equal to the persisted lot `birdDamagePct`. `lat.md/design-decisions.md#Evidence over claims` (57–65): publication requires collected artifacts, not prose.

## Source evidence — settlement is real

| Effect | Status | Citation |
|---|---|---|
| Hidden pressure reduces daily pest quality via a trailing factor | source-verified | `src/farmbench/engine/agronomy.ts#createAgronomySystem` line 1742 calls `wildlifeFieldFactor(field, completedClock, seed)` inside `fieldPestQuality` chain |
| Factor flows to stand quality and harvest bushels | source-verified | `engine/agronomy.ts` stores `pestQuality` (~2033); `engine/phenology.ts#addQualitySample`/`meanDailyQuality` accumulate/average; `lat.md` stage 5 cross-check in `prompt_results/agent-readiness-v6/vertebrate-pest-farmer/05-efficacy.md` (historical lead) |
| Install charges cash and posts a balanced ledger entry | source-verified | `engine/wildlife.ts#installWildlifeControl` lines 715–747; `postLedgerEntry`, `accountBalanceCents` |
| Control reduces damage only for targeted species, best single efficacy, decays/expires | source-verified | `engine/wildlife.ts#wildlifeDamageRemainingForSpecies` 410–429, `#controlEfficacy` 272–291 |
| Sunflower bird exposure is computed identically in observation and harvest | source-verified | `engine/observe-alerts.ts:3940–3957` uses `birdDamagePctForExposure`, matching `engine/wildlife.ts#birdDamagePctForExposure` 448–461; persisted as lot `birdDamagePct` per `lat.md/precision-agronomy.md:87` |
| `crop_damage` neighbour complaint is a real Night consequence | source-verified | `engine/wildlife.ts#wildlifeCropDamageComplaint` 625–638 → `engine/community.ts#applyWildlifeNightComplaints` (historical lead at `prompt_results/agent-readiness-v6/.../06-alerts-and-standing.md`) |
| No wildlife persona/counterfactual lane | source-verified (grep) | `grep -r wildlife src/farmbench/runner` → no matches; no `wildlife:` seam in opening state (`src/farmbench/engine/wildlife.ts#recordWildlifeObservation` 813–824 creates it) |

## Live caller chain for the yield effect

`install_wildlife_control` tool → `engine/wildlife.ts#installWildlifeControl` → field `wildlife.controls` → per-tick `agronomy.ts:1742` `wildlifeFieldFactor` → `wildlifeDamageRemainingForSpecies` lowers `damage` → stand `pestQuality` → `phenology` quality accumulator → `biologicalYield` at harvest → graded lot and sale cash. This is not notice-only: the factor is a multiplicative yield input.

## What works

- Treatment changes yield (through the trailing damage factor) and cash (through the install ledger debit and later sale of the harvested lot).
- The threshold floor (`economicThresholdForSpecies`) gates whether hidden pressure causes damage at all, so the economic threshold is load-bearing for settlement, not decorative.

## What is broken / missing

1. **F6 (Low): no committed counterfactual.** The runner has no wildlife persona lane and the committed reference artifact carries no wildlife seam, so a careful-vs-neglect seed-1 pair is not published evidence. Per `design-decisions.md#Evidence over claims`, the threshold decision's value is not collected proof. (This is a corroborating historical lead from `prompt_results/agent-readiness-v6/vertebrate-pest-farmer/07-profit.md`, re-verified by grep here.)
2. **Design tension (not a new severity-ranked finding):** scouting is the opt-in that creates `field.wildlife` (wildlife.ts:813–824), which flips the field from factor 1 to `1 − damage` even with no control installed. The tool description and `activationNotice` disclose this (`tools/registry/wildlife.ts:36, 223–225`), so it is documented rather than a hidden side effect; but a "no-action" baseline takes zero wildlife loss while the info-buyer self-activates loss. Combined with F1/F3, the agent pays to see noisy pressure and is then governed by hidden pressure it cannot attribute exactly. See [06-leak-check.md](06-leak-check.md).

## Fix

Add a paired careful-vs-neglect wildlife lens to the committed reference set (seed 1), asserting that the protected field's realized NAV/yield exceeds the never-scouted field once scouting cost and control cost are charged; this makes the threshold decision evidence-backed. Keep the settlement path (`agronomy.ts:1742`) exact; do **not** change it to consume noisy sightings, because the documented contract says hidden pressure stays authoritative after sightings go stale.
