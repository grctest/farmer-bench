# Stage 3 — Method choice

Verdict: **Partially functional**. Both doors record the shared `dispose`
care duty and clear the clock (DS-01 confirmed), but they price the same
methods incompatibly, only the predation door sets the disease/predation
method factors, and the husbandry door’s affordability check excludes its
own method+fine legs.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `husbandry_task task=dispose` method `render`/`renderer`/`compost` | animal-care order 90 `M/A/E`, avail livestock>0 | care-task handler | `recordCareTask(dispose)` at handler start; method fee; late fine | clocks read duty (stages 2/4) | `care.recentTasks` (cap 20); **no method field** | result `disposal{method,methodCents}` | spec 2500 + method 5000/1500 (+15000 late) via `payCost` | `tools/registry/animal-care.ts:511-528,632-727`; `engine/care.ts:128-133` | Partial — DS-G4a/b |
| `husbandry_task` compost gate | same | bedding-within-30d check else `COMPOST_COLD` (returns pre-task state, non-destructive) | none on reject | — | bedding task ordinals | rejection reason names renderer | none | `animal-care.ts:673-691` | Pass |
| `manage_predation action=dispose` method `render`/`compost`/`bury` | predation order 95.4 `M/A/E` | `chooseDisposalMethod` | fee `DISPOSAL_METHODS`; `recordDisposalCareTask`; sets `predation.disposalMethod` | factors read Night (stage 5) | care duty + predation seam | result economics table | fee only (1800/400/600) | `tools/registry/predation.ts:98-121`; `engine/predation.ts:134-163,531-563` | Partial — DS-G4a |
| `manage_predation action=register` | same | `registerPredation` | free opt-in seam (bedding 90, pests 4) | predation Night starts | `herd.predation` | status | none (0c) | `engine/predation.ts:233-262` | Pass |

## Trace

- DS-01 confirmed: husbandry door records via generic `recordCareTask`
  (animal-care:528, before disposal block) and predation door via
  `recordDisposalCareTask` (`predation.ts:554` → `care.ts:747-753`); both
  write task `dispose` that `pairedDisposalClear` consumes. Vocabulary:
  husbandry accepts `renderer→render` alias + `compost` only (639-645);
  predation accepts `render|compost|bury` (predation.ts registry:101-107);
  `bury` exists only behind free predation registration.
- **Price divergence (DS-G4a, High):** timely render costs 2500(spec)+5000 =
  **7500c** via husbandry vs **1800c** via predation; compost 4000c vs 400c;
  bury 600c predation-only. Same carcass, same duty record, 3–10× price by
  door. Accounts also differ (`losses` via payCost vs `veterinary` via predation `pay`).
- **Factor divergence (DS-G4b, High):** `predationIntroductionMultiplier`
  returns 1.0 when `herd.predation === undefined` and otherwise multiplies
  by `DISPOSAL_METHODS[method].diseaseFactor` (predation:827-846). The
  husbandry door never sets a method, so a paid renderer collection through
  it earns the bury-equivalent disease factor 1.0; the predation door’s
  `disposalMethod` is also **permanent seam state** (set on every disposal,
  never per-carcass/expiry), so one render decision discounts disease
  introduction indefinitely until changed.
- **Cash-guard gap (DS-G4c, Medium):** husbandry handler checks
  `spec+wage` only (animal-care:480-487); method fee and 15000c late fine
  post afterwards via `payCost` (180-199) with no balance check — exact-funds
  calls can drive cash negative. Predation door checks method fee upfront
  (`predation.ts:542-544`). Compost-cold rejection correctly returns the
  **original** state (682), discarding the already-applied local spec/care
  mutations — non-destructive ✓.
- Completion semantics (head-blind pairing) are audited in stage 4 (DS-G1):
  one duty clears one death *movement ordinal*, whatever its `head`.

## Gates

Exposed: Partial (two vocabularies, bury door-gated). Executed ✓ both.
Effective: Partial (factors door-dependent). Settled: Partial (DS-G4a/c).
Observable ✓ result economics on predation door; husbandry result omits
spec-vs-method split beyond `methodCents`.
