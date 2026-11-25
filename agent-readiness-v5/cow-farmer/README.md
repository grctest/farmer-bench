# Cow farmer — agentic readiness audit (v5)

Fresh intent-versus-current-code audit of the narrow dairy/beef cattle-only strategy in `prompts/02-cow-farmer.md`. Deliverables are analysis only; no `src/`, `tests/`, catalogs, configuration, or `lat.md/` files were changed, and no live model provider was called.

## Bottom line

**Verdict: NOT fully functional.** Cattle are reachable and many actions settle real state, but the narrow persona is not a reliable, profitable 365-day agent loop on seed 1. The dairy branch has a structural cold-chain defect and no lactating-cow acquisition class; the ordinary open-cow route leaves too little milk, while a near-term bred purchase is only a workaround. The beef branch has live growth/sale mechanics, but herd-level reproduction, zero-head resurrection/value, incomplete sale gates, and free-input paths prevent a clean playability/profitability claim.

**Open findings:** 1 Critical, 11 High, 9 Medium, 3 Low.

Highest-priority open issues:

1. **C1 — dairy cold chain is undersized for ordinary Iowa summer heat.** The default/service cooler removes 1.5 C/tick while passive gain at 35 C is 3.84 C/tick; no public tool installs the 4.1 C/tick capacity that the repository's own test says is required. A seed-1 dispatcher year lost most milk after warm-tank failures.
2. **H1 — no lactating-dairy acquisition.** `buy_livestock` creates `lactationDay` absent/zero; an ordinary day-1 open cow calves around day 284, leaving about 81 days of milk. A near-term `bred` purchase is a workaround, not a proper production class.
3. **H3 — zero-head herds keep breeding and, in `herd` detail, retain full NAV.** Cold/wet husbandry losses are also omitted from death movements, hiding deadstock duties.
4. **H4/H5/H6 — compliance and sale perimeters are incomplete.** MMP is unreachable for cattle-only runs; alternate livestock outlets bypass movement certificates; future processor slots are not reserved; processor fees/transport remain incomplete.
5. **H8/H10/H11 — free-production paths distort economics.** `husbandry_task feed/water` mints reserves, forage/pasture cuts mint unbacked inventory, and stored manure can be exported at zero freight for positive cash.

## Method and evidence labels

- Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md`. No `plans/` or `deferred/` documents were read.
- `lat search` returned no results and `lat locate` returned no matches in this environment; direct document reads were used.
- Formed current findings from current `src/` first. Only then consulted `agent-readiness-v4/cow-farmer/` and `agent-readiness-v3/cow-farmer/findings-and-fixes.md` to re-status historical findings.
- Runtime probes used seed `1` through `createRun` → `createSession` → `invokeTool`, with `advance_one_day` for full-day advancement. Probe scripts were written only under `/tmp/opencode`: `cow-audit-structure.ts`, `cow-audit-year.ts dairy|beef`, `cow-audit-beef-target.ts`, `cow-audit-beef-fed.ts`, and `cow-audit-beef-trace.ts`.
- **Source-verified** means traced in current source but not executed. **Runtime-probed** means actually executed and observed. **Arithmetic-only** means computed from current pure helpers, not a dispatcher run.
- Validation note: the built-in `lat_check` returned `Check failed`, the `lat` CLI is not installed on `PATH`, and lint/type/test binary attempts were blocked by the same workspace `EIO` errors. No `lat.md/` files were changed, as required by scope.

## Runtime evidence

| Probe | Result | Evidence class |
|---|---|---|
| Registry/orientation, seed 1 | 435 registered tools; cattle tools and read surfaces present. Adult beef purchase succeeded and survived creation. `get_mmp_status` reported 400 effective AU, `safo_exempt`, because the opening state carries a 1,000-head swine CFO (400 AU). Generated schemas for cattle tools expose hundreds of unrelated keys and no required action-specific fields. | Runtime-probed |
| Six-cow dairy year, seed 1 | Public-dispatcher run reached year 1 day 1, tick 1460. Paid TMR/mineral/bedding, used milking parlor delivered immediately, milk collected/sold weekly. Only 40 collections succeeded; 20,595 lb sold for 744,877 cents. Terminal NAV 15,422,098 versus opening 21,134,000: **−5,711,902 cents**. No harness errors. Warm-tank failures/dumps recurred from roughly day 34 and again from day 219. | Runtime-probed |
| One-cow beef years, seed 1 | Two 365-day dispatcher runs ended at tick 1460 with **−3,057,031** and **−3,077,412 cents**. The first used open pasture shelter and showed a birth movement but no death movements while head fell to zero; the second used a barn but no trough heater and recorded later deaths. Neither sold a calf. | Runtime-probed |
| Targeted calving trace, seed 1 | An open-shelter cow lost head to cold/wet discipline around calving; the herd reached zero the next night without corresponding discipline death movements. A separate unfed cow died on day 16, yet its gestation continued and produced a day-284 birth on a zero-head herd. | Runtime-probed |
| Pure helper arithmetic | Wood's curve at the calibrated peak produces 23,452.6 lb per 305-day lactation. A feedlot starting at 250 kg needs 319 simulated days to reach 650 kg at the live gain ceiling; full-weight carcass conversion values one head at 300,931 cents versus 186,577 cents through the 62%-dressing processor path. | Arithmetic-only |
| Relevant existing tests | Test sources were read. `tests/unit/engine/w6-livestock-environment.test.ts:53` explicitly expects a 35 C ambient to warm the default cooler and requires `coolerCapacityCPerTick: 4.1` to hold 3 C. Test execution was attempted but blocked by workspace filesystem `EIO` errors. | Source-verified; runtime blocked |

The later healthy-beef rerun, a dispatcher feedlot year, and additional adversarial probes could not be completed because the workspace began returning intermittent `EIO`/module-not-found errors to Bun and Node. The executed 365-day results above are real; no missing result is inferred.

## Stage summary

| Stage | Exposed | Reachable | Functional | Discoverable/executable by a correct agent | Verdict |
|---|---|---|---|---|---|
| 1 Orientation | Yes | Yes | Partial | Partial: rich herd reads, but misleading dump share, weak reserve alerts, incomplete dates/status | Partial |
| 2 Acquisition | Yes | Yes | Partial | Partial: purchase/input paths work; no lactating class; free forage/housing paths | Partial |
| 3 Reproduction | Yes | Yes | Partial | Partial: herd-level chain works; depth, zero-head and second-birth behavior broken | Partial |
| 4 Feeding/health | Yes | Yes | Partial | Partial: real mutations, but free reserves, caller-trusted skill and incomplete work capacity | Partial |
| 5 Milk/growth | Yes | Yes | Partial | No for reliable dairy; partial for beef: live curves, dead cattle market rhythm | Blocked/partial |
| 6 Manure/compliance | Yes | Partial | Partial | Partial: storage works; MMP unreachable; compliance inputs caller-controlled | Partial |
| 7 Sale | Yes | Yes | Partial | Partial: aliases settle, but gates/fees/capacity/dressing are inconsistent | Partial |
| 8 Profit | N/A | N/A | No clean proof | No: seed-1 dairy/beef probes lost money; feedlot margin depends on conversion overvaluation | Not proven |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Acquisition](stage-2-acquisition.md)
- [Stage 3 — Reproduction](stage-3-reproduction.md)
- [Stage 4 — Feeding and health](stage-4-feeding-and-health.md)
- [Stage 5 — Milk and growth](stage-5-milk-and-growth.md)
- [Stage 6 — Manure and compliance](stage-6-manure-and-compliance.md)
- [Stage 7 — Sale](stage-7-sale.md)
- [Stage 8 — Profit](stage-8-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity and status

- **Critical:** blocks the core persona loop or makes a full season unreliable.
- **High:** advertised capability dead, materially misleading, economically exploitable, or a major compliance gap.
- **Medium:** partial/dead mechanic, hidden state, or material agent friction.
- **Low:** localized schema/document/helper drift.
- Prior statuses use **FIXED**, **PARTIAL**, **still-open**, **NEW**, or **REGRESSED**. v4 is historical evidence, not authority; all statuses below were re-derived from the current tree.
