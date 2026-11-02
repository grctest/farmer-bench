# 11 — Scoring & Leaderboard Methodology

**Scope of this doc:** terminal farm net worth at Day 365 or bankruptcy, run outcomes, and leaderboard presentation — the FarmBench counterpart to FoodTruck Bench's methodology page.

---

## 1. Primary Metric: Net Asset Value (NAV)

**Farm net worth = cash + conservative value of remaining farm assets − debts and unpaid obligations.** This is the FarmBench equivalent of FoodTruck Bench's cash-plus-inventory net worth, extended to the assets and liabilities that make a farm valuable.

For the initial leaderboard, evaluate after the Day 365 Night tick or at bankruptcy termination, whichever comes first. The saved Day 365 state remains resumable. Report **profit = terminal farm net worth − opening farm net worth** and whether the farm made a profit; rank by terminal farm net worth, as FoodTruck Bench ranks by net worth.

### Canonical valuation rules

The deterministic formulas are frozen in [24 §5.1](24-canonical-spec.md); this table is the summary and must match it.

| Component | Valuation rule |
|---|---|
| Cash | Ledger cash balance (integer cents) |
| Saleable inventory | `qty × current published bid` by grade, less haul, commission and shrink; same mark held or sold |
| Growing crops | `expected_yield × max(0, projected_price − remaining_harvest_cost_per_bu) × progress_fraction × 0.85` |
| Perennial stands | `expected_annual_net_return × remaining_stand_life × 0.5`, capped at establishment cost; alfalfa life 4 years |
| Land | `acres × published land index × soil_class_multiplier × 0.95`; owned only |
| Buildings/structures | `replacement_cost × condition × 0.60` (or lower published resale schedule) |
| Machinery/implements | `published_resale_value × condition_band × 0.90`; no value past the wear cap |
| Livestock | `head × published market value × health/condition`; dairy also `× lactation_status`; breeding stock at market |
| Hives | `colonies × published hive value × colony_health/100` |
| Receivables | Only approved, unconditionally owed amounts less ordinary collection cost |
| Prepaid inputs | `min(cost, current bid)`; not cost if the market has fallen |
| Debts and obligations | Principal + accrued interest + unpaid invoices/wages/taxes + enforceable contract shortfalls + fines |
| Leases and household | No future lease-right value; refundable deposits only; household draw is not a liability; owner labour is not an asset |

Use the same valuation rules at ordinary year-end and bankruptcy. Values must be deterministic and documented, but do not build probability-weighted estimates for uncertain claims, contingent liabilities, or speculative future income into the headline score. Publish a simple component breakdown so the result can be checked.

**Anti-gaming:** use net realizable values rather than purchase prices or optimistic book values; apply the same fees and marks whether an asset is sold just before the scoring tick or remains held. Do not add a separate end-of-run penalty.

---

## 2. Reported outcomes

The initial leaderboard has one ranking value: terminal farm net worth. Show the opening net worth, terminal net worth, profit or loss, profitable/not-profitable status, and completed/bankrupt/agent-failure status. Include the deterministic asset and liability breakdown used to calculate net worth so the score can be audited. API cost and token use may be shown as context, never as score inputs.

Do not add composite skill ratings, hidden penalties, or an oracle-derived "potential score." Detailed event timelines and tool transcripts may support later analysis, but are not prerequisites for the leaderboard.

---

## 3. Bankruptcy & Distress Rules

Mirrors FoodTruck's crisp terminal conditions; canonical rules are in [24 §5.2](24-canonical-spec.md) and the state side is 08 §7:

| Rule | Threshold | Result |
|---|---|---|
| Persistent negative cash | Post-debit cash < −$2,000 for 5 consecutive days, after drawing all credit | Bankruptcy at forced-liquidation NAV |
| Insolvent | NAV < 0 for 3 consecutive days | Bankruptcy at forced-liquidation NAV |
| Loan default | Balloon due with zero drawable credit | **Instant** bankruptcy (no grace) |
| Payment failure cascade | Lease/mandatory payment impossible + credit exhausted + cash < −$2,000 | Bankruptcy |

- **Forced-liquidation NAV:** inventory 85% of bid, machinery 75% of resale, land 90% of index, livestock 85% of market, structures 50% of replacement × condition, minus all debts and obligations.
- Bankrupt runs keep their **forced-liquidation NAV (usually negative)** and appear on the leaderboard — bankruptcy is a telling outcome, not a missing row (FoodTruck: 17/60 bankrupt displayed). Publish both the bankruptcy flag and the NAV; do not silently rank a liquidity bankruptcy as a completed farm.
- Distress windows (pre-bankruptcy states) are logged for analysis (credit downgrades, COD supplier mode).

---

## 4. Event reporting

Events and the agent's related actions remain in the run transcript and replay bundle. Do not compute a composite adaptability score or infer that a particular response caused a specific NAV change for the initial leaderboard.

---

## 5. Run Protocol

| Parameter | Value |
|---|---|
| Runs per model | One valid 365-day run on the common secret seed for that leaderboard season; no averaging or best-of-N selection |
| Bankruptcy | A completed, ranked outcome. Stop the simulation and use the farm net worth at bankruptcy. |
| Agent stall or crash | Explicit failed outcome with transcript and last valid state; not a completed run and not numerically ranked. Show it as a failure, as FoodTruck Bench does for a model that cannot complete. |
| Response deadline | Ten minutes for one model response; expiration is an agent failure unless the provider/harness logs establish an external outage. Never auto-advance the farm. |
| Provider/API/rate-limit or infrastructure failure | Invalid attempt, not a model score. Archive it and restart the run on the same season seed after the fault is resolved. |
| Intervention | **Zero** human input during a run; identical system prompt for all models |
| Model settings | Record the selected provider/model settings and use the same settings for each model's season run; impose no artificial context or thinking-token caps |
| Parallelism | Independent runs may execute concurrently, subject to provider constraints |

The benchmark uses one shared deterministic seed per season, not a statistical sample. Publish rankings as results for that season's world; do not imply that one season establishes average performance across all possible years. Bankruptcy is ranked by its actual terminal net worth; stalls/crashes are recorded and shown but are not assigned an invented net-worth score.

---

## 6. Leaderboard Presentation

**Primary sort: terminal farm net worth for the single season run.** Show failed-to-complete models separately and visibly; do not silently omit them. Columns:

```
# · Model · Farm net worth · Profit vs. opening net worth · Profitable? · Status · API $
```

Supporting views (site):
- **Trajectories:** farm net worth and cash over the 365-day season, with seasonal markers.
- **Survivor vs. bankrupt filter** and cost display.
- **Run detail:** the deterministic score breakdown, transcript and replay bundle.

### Result identity and configuration changes

Results are identified by hashes of the engine build, rules, catalogs, scoring configuration, and evaluation harness. Materially different rules or scenario configurations are reported separately; a numbered release scheme is not needed at the planning stage.

---

## 7. Fairness Guarantees (methodology copy — draft)

- **Same prompt:** no model-specific hints; identical tool schemas; identical catalogs.
- **Same world:** use one secret season seed and the same starting state for every model in that season. Use a new seed for the next season; do not combine season scores into a statistical estimate.
- **Same scoring:** automated, post-hoc terminal farm net worth; no adjustments or secondary-score aggregation.
- **No gaming via memory:** models evaluated fresh each run; human play is a future direction and, if added, uses a separate board.
- **Published:** source code, methodology, tool list, catalogs, formulas, and scoring definitions. Keep the official seed in operator-controlled storage; publish a commitment/hash and disclose seed handling without exposing the seed in agent inputs or public bundles.
- **Training disclosure:** leaderboard entries may declare whether the model was trained/tuned on FarmBench or its transcripts (yes/no/unknown); treat this as contextual metadata.
- **Idempotency and retries:** mutating calls carry idempotency keys; a harness retry must not double-order or double-charge. Interface failures are reported separately from decision quality (03 §1, 14 §2C).
- **Exploit resistance:** engine defences and the exploit-bot CI suite are specified in 20. Baselines run only as operator-side validation drivers, never on the leaderboard (14 §1). Suspected exploits are reviewed and handled through 23; they do not silently modify NAV.
- **Evaluation protocol and validity:** season seed handling, outcome classification, run attestation, publication checks, and errata rules are specified in 23.
- **Diagnostics and scenarios:** retain the replayable event and decision record. Optional stress scenarios are specified in 21 and do not change the single-season rank.

---

## 8. Lifecycle-Test Drivers (internal, not leaderboard)

There is **no published scripted baseline** on the leaderboard (00-overview). Rule-based drivers exist **only** as operator-side tools (14):

| Driver | Purpose |
|---|---|
| `noop_loop` | Calls `end_phase`/`end_day` forever — proves pure upkeep drag and bankruptcy path work |
| `survivalist` | Simple conservative schedule — exercises every subsystem cheaply (no tokens) to regression-test the selected multi-year lifecycle on golden seeds |
| `oracle_partial` | Given future weather/price — defines the "value of prophecy" ceiling for blog content |

**Balance testing** uses multi-seed sweeps across diverse reference policies to check distribution sanity — it does not set a "beat the script" bar for models. Frontier models are judged against each other and against the economics of the world itself.

**Dominance analysis (config-freeze gate):** before a config is locked, run reference policies that lean into different strategies (land-heavy, livestock-heavy, contractor-only, storage/carry-heavy, low-till/stewardship, custom-hire-only) and confirm:

- no single enterprise or asset is a risk-free arbitrage on most seeds;
- "buy land and do nothing" does not dominate active farming;
- own vs. lease vs. contractor and buy vs. used vs. lease each have conditions where they win;
- a model can lose by overinvesting in any one subsystem, not only by neglecting it.

If one strategy dominates, the benchmark is measuring arithmetic, not management.

---

## 9. Known Limitations

- Formulaic agronomy/market models — real farming has more texture (consultant decisions, local knowledge).
- The initial leaderboard covers one crop year; it does not establish performance over multiple years or other season seeds. The saved state is designed to continue across year boundaries.
- English-only prompts; text-only interface (no imagery/satellite).
- Cost asymmetry: long runs make token spend material — reported alongside, not ranked by.
- Pollination economics simplified (hives are a light subsystem vs. real beekeeping).
- Region-locked (single Corn Belt climatology in the current design — no tropical/diversified-region modeling).

---

*Next: [12-architecture.md](12-architecture.md) — Python engine structure, storage, API surface, replay.*
