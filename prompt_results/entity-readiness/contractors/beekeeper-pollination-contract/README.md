# Beekeeper pollination contract — agent-readiness audit (index)

Single-entity FarmBench audit of the neighbour-apiary pollination-contract service. Source-first, read-only, no dispatcher probes, no live provider. All findings are derived from current `src/` and labelled **source-verified**; no runtime success is claimed.

## Audit frame (recorded once, used for all evidence)

| Item | Value |
|---|---|
| Entity | Beekeeper pollination contract only (`manage_bees` actions `offers` / `accept_contract` / `inspect_contracts`) |
| Persona | Agent farming a 365-day season who buys colonies for a bloom window and checks settlement |
| Seed | **none executed** — source-only; seed symbol is threaded but no dispatcher run was authorized |
| Ruleset | `standard` (default; apiary system is in the standard system set) |
| Opening scenario | Default `createScenario` state: `clock {yearIndex:0, day:1, morning}`, `apiary: []`, neighbours loaded from catalog incl. `neighbour-apiary` |
| Horizon | 365 days / `yearIndex 0` (one scored crop year) |
| Runtime | **not re-probed** — dispatcher probes not authorized; no `bun test`, no full check chain, no live provider |
| Evidence classes used | `source-verified` (all material claims), `committed-artifact` (no claims relied on), `historical` (prior audit read only for ID/probe preservation), `runtime-probed` (none) |
| Design docs read | All required current `lat.md/*.md` (non-test), root `README.md`, `CHANGELOG.md`; current map files only; no `plans/` or `deferred/` used for status |
| Prior audits | Read **after** source findings, only to preserve IDs/probes; their status claims are `historical` and were not adopted |

## Verdicts (one overall, separate technical/economic)

- **Overall: Partially functional.** The intended happy path (offer → accept before bloom → seam write → flowering-gated settlement → cash/NAV) is wired and source-reachable, but a core accept path corrupts state and the advertised crop-pollination benefit is absent.
- **Technical support: Partially functional.** Exposed/Reachable/Executed pass for the happy path; Effective and Settled fail materially (BP-01…BP-04); no runtime confirmation.
- **Economic: Not functional (as a buyer-side pollination service).** The fee posts as **cash revenue to the farm**, not as a cost to a buyer, and rented colonies are **excluded** from the crop pollination factor, so the contract yields no positive yield effect on the contracted field. Bounded to one contract/year; no profitability evidence exists.

## Finding counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | BP-01 |
| High | 2 | BP-02, BP-03 |
| Medium | 5 | BP-04, BP-05, BP-06, BP-07, BP-08 |
| Low | 2 | BP-09, BP-10 |

## Documents

- `stage-1-identity-discovery.md` — identity, service ID, not-bookable neighbour
- `stage-2-effect-vs-record.md` — real colony rental / field effect vs. contract record
- `stage-3-best-time.md` — bloom-window offers and timing
- `stage-4-worst-time.md` — late/early accept and settlement-risk strings
- `stage-5-booking-capacity.md` — offer IDs, capacity, integer hives, one/year rule
- `stage-6-pricing-reputation.md` — per-hive fee formula, catalog drift, caller control
- `stage-7-quality-gates.md` — seam placement, per-acre requirements, on-farm stop
- `stage-8-cancellation-failure.md` — cancellation, penalties, rejection codes
- `stage-9-interactions.md` — fields, herds, machines, staff, spray hazard
- `stage-10-settlement-nav.md` — ledger, cash, NAV, persistence, risk string
- `stage-11-standing-reputation.md` — neighbour standing / counterparty reputation
- `stage-12-profit-repeatability.md` — fee vs. yield gain, second-year offers
- `stage-13-invariants-365d.md` — invariants, guard paths, 365-day durability
- `findings-and-fixes.md` — ranked findings, exact fixes, regression scenarios
- `verification.md` — gate-by-gate verification matrix, method, limits
