# Consequence audit — alfalfa

Audit of what happens after an alfalfa stand is seeded too late into winterkill,
is left unharvested or cut late, is rain-damaged or wet-baled, is thinned by
repeated cutting pressure, or is rejected at the forage buyer.

Prompt: `prompts/consequences/crops/14-alfalfa.md`. Re-derived on 2026-12-29 from
the current `src/` tree, the catalog and `lat.md/`. No runtime probe was executed.

## 1. Run identity and evidence contract

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3 noted as **not re-probed**) |
| Ruleset | `standard` |
| Opening scenario | standard opening; field, stand and lot ids are dynamic and read from state |
| Observability / detail | `full`; livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; stand-age decline and crop-year rollover assessed at 730 days |
| Realism seam | `realism_v1` for zone/weather parity checks |

Evidence classes used throughout:

- **source-verified** — read from current `src/` (symbol, caller chain, constant).
- **committed-artifact** — an artifact in the repo (`lat.md/`, catalog JSON, `api-manifest.json`).
- **runtime-probed** — none. Runtime behaviour was not re-probed and no operator
  authorization for a probe was supplied.
- **historical** — prior `prompt_results/` text only; never proof of current behaviour.

A helper, constant, profile string or notice that has no live caller is **not**
counted as an implemented consequence (F-09, F-13, F-14).

## 2. Overall verdict

**Partially functional.**

- **Technical support: partial.** Seeding, cutting, baling, storage, grading,
  sale, termination and the forage Night loop exist and are reachable. But the
  defining multi-year hazards are only partially implemented: there is **no
  winterkill mechanic**, **no stand-thinning state**, the
  `alfalfaStandAgeFactor` **0.65 floor is unreachable** (4-year stand life caps
  age at 4 → factor 0.76), the catalog cut-month window (5/6/8/9) is **never
  gated**, and the named buyers (`processor`, `feed_mill`, `coop_contract`) have
  **no hay outlet**.
- **Economic result: source-derived only.** `sample` hay earns 15% less than
  US No. 1 through `GRADE_DISCOUNTS`; a ≥22% bale refuses at bale and sale; an
  18–21.9% bale carries a nightly combustion draw up to 20% of the lot; storage
  spoilage is posted to the ledger. But the bale-loop yield ignores stand age
  and stand potential (fixed 6,000 kg/ha), and the hay value authority (18¢/kg)
  drifts 20% from the catalog alfalfa spot (15,000¢/t).

## 3. Per-entity coverage summary

| Entity / current id | Technical support | Economic result | Notes |
|---|---|---|---|
| Alfalfa stand `alfalfa` | Partial | Partial | Persists 4 years; no winterkill, no thinning; cut months never gated |
| `forage_cutter` (`crop_scope` alfalfa) | Functional | Partial | Scope + capability gate fires; `manage_forage` one cut per crop-year; baler has empty `crop_scope` |
| Follower field (dynamic id) | Functional | Functional | +2% legume credit through `refinedRotationQualityFactor` and `rotationQualityCreditEligibleSuccessor` |
| Buyers `processor` / `feed_mill` / `coop_contract` | Not applicable | Not applicable | No hay buyer channel; `sell_forage` spot only |
| Hay store (dynamic lot id) | Functional | Partial | Spoilage, combustion, aging alert; holding-hour refusal branch is redundant |

## 4. Coverage caveats

- Not re-probed: no fixed-seed dispatcher run, no replay, no year-boundary tick.
  Every claim is source-derived arithmetic or persisted-state shape.
- `alfalfa.json` publishes no `stand_life_years`; the 4-year life is a hardcoded
  literal in `crop-completion.ts` and `crop-zones.ts`.
- The `forage` seam (`manage_forage` → hay inventory) and the crop
  `harvest_field` path are two alfalfa harvest channels with different unit
  scales and refusal matrices; the report keeps them separate.
- Dynamic field, stand and lot ids are never invented; every chain names a
  symbol and, where an id is needed, describes how to read it from state.

## 5. Severity definitions

Per the shared consequence contract: **Critical** — the stated consequence
cannot happen and the gap breaks the audit premise; **High** — a required
consequence gate fails or a stated behaviour is provably absent; **Medium** —
the consequence exists but is inconsistent across paths or leaks value;
**Low** — dead helper, doc drift, or redundancy with no live effect.

## 6. Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
