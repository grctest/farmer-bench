# 24 - The welfare-premium farmer: agentic sales readiness audit

**Prompt:** `prompts/sales-prompts/24-welfare-premium-farmer.md`
**Codebase:** FarmBench (`/workspace/farmer-bench`)
**Lens:** welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## Verdict

**WORKS WITH GAPS - conditional pass.**

The welfare-to-price mechanism is **not cosmetic and the suspected dead seam is disproven**: `welfarePremiumMultiplier` has live callers in the product sale, live-animal sale, auction, and processor-delivery paths, and a fixed-seed probe shows the multiplier landing in posted cents. `WELFARE_MINIMUM_STANDARD` (50) is enforced at the processor doors, not just displayed.

The gaps are about *uniformity and fidelity*, not liveness:

- a processed lot's frozen welfare score is only consulted for `meat-chicken`, so the band silently disappears once the source herd is gone (High);
- the processor welfare floor is not applied on the `sell_product` processor-pickup branch (High);
- product-sale welfare is priced from the species average, not the lot's source herd (Medium);
- `cull_livestock` pays no welfare band at all (Medium);
- the six alternate milk outlets are unreachable because `outlet` is not in any tool schema (Medium);
- pre-sale cull quotes/readouts omit the welfare and procedure multipliers that settlement applies (Medium);
- the 65/50 thresholds are not published anywhere on the tool surface (Low).

Full severity ranking and exact file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| # | Stage | Document | Status |
|---|-------|----------|--------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Partial - welfare score/band/multiplier shown; 65/50 thresholds not shown |
| 2 | Care actions | [02-care-actions.md](02-care-actions.md) | Works - care moves real welfare components |
| 3 | Premium helper | [03-premium-helper.md](03-premium-helper.md) | Works - live callers, real cash |
| 4 | Penalty band | [04-penalty-band.md](04-penalty-band.md) | Partial - applied in most outlets, missing on `cull_livestock` |
| 5 | Minimum standard | [05-minimum-standard.md](05-minimum-standard.md) | Partial - enforced at processor doors, bypassable via product pickup |
| 6 | Processor acceptance | [06-processor-acceptance.md](06-processor-acceptance.md) | Partial - rejects < 50 and reprices above; one bypass |
| 7 | Public sale | [07-public-sale.md](07-public-sale.md) | Works - engine quote used, caller prices rejected |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works in micro-probes; full 365-day run not executed (operator constraint) |

## Method and evidence rules

- Static evidence: `file` + symbol, plus its live-caller chain, as the prompt requires.
- Runtime evidence: small fixed-seed (`seed 1`) dispatcher probes only. **No test suite, golden test, or full 365-day run was executed** - the operator forbids it for compute reasons. Section 8 reasons about the full year from code plus bounded probes and states what a full-year run should assert.
- All probes use `createRun({ seed: '1' })` and the real tool dispatcher (`createSession` / `invokeTool`), not handlers in isolation, except where a note says otherwise.

### Reproducible probes

Each probe was a one-liner run from the repo root with `bun -e` (Bun 1.3.14). The abbreviated observed results:

| Probe | Calls | Observed |
|-------|-------|----------|
| P1 orientation | `buildObservation(createRun(seed 1).state)` | herd H-001 welfare `{score:80, band:'good', premiumMultiplier:1.034, eligible:true, components:{space:25,housing:12,health:20,bedding:6,scc:10,care:7,procedure:0.5,facility:10}}`; `welfareCertification` card with `premiumPct:8`, two processor outlets, `recordCount:0`; the strings `premiumFloor`, `minimumStandard`, `welfareFloor` do **not** appear anywhere in the observation |
| P2 care | `husbandry_task {herdId:'H-001', task:'bedding'}` | `OK`; welfare 80 -> 87 (`bedding` 6 -> 10, `care` 7 -> 10) |
| P3 production + sale | `husbandry_task feed` + `water`, 2 nights, `manage_livestock action:collect product:eggs`, `sell_product {product:'eggs', qty:10}` | `productUnits` 0 -> 45.5 -> 93.0; egg lot 93 units / 2480c; sale `OK`, 10 eggs at 320c/dozen, `revenueCents:277` (base would be 267 at 1.0) |
| P4 processed-lot band | `process_livestock {headCount:1}`, then `sell_product spent-hens`; then process remaining 59, then `sell_direct spent-hens` | 1 head with herd alive: `welfareScore:80, welfareMultiplier:1.034`, revenue `155c` vs 150c book. After the herd is gone: revenue `9000c` for 60 head (= 150c/head, multiplier 1.0) |
| P5 tool visibility | after processing the last head: `sell_product spent-hens` | rejected `PHASE_NOT_ALLOWED` (`TOOL_NOT_AVAILABLE` alias), phase `morning`; `sell_direct {channel:'direct_local'}` on the same lot returns `OK` |
| P6 processor delivery | `send_to_processing {species:'layer', headCount:10}` | `OK`; `welfareScore:80`, `welfareMultiplier:1.034`, `publishedWelfareMultiplier:1.034`, `basePayoutCents:1500` -> `welfareBasePayoutCents:1504`; processor standing 50 -> 52; receivable `PROC-0-1-1` due day 15 |
| P7 caller prices | `sell_product {priceCentsPerUnit:9999}`; `manage_livestock {action:'sell', priceCentsPerHead:999999}` | first: `INVALID_SALE` "product price is catalog-controlled"; second: `OK`, `priceCentsPerHead:124` (engine), caller value in `ignoredArgs` |
| P8 cull outlet parity | `cull_livestock {headCount:1}` on a fresh seed-1 run | `OK`, `priceCentsPerHead:120`, `payoutCents:116` - no welfare term. Same herd via `manage_livestock action:sell`: `welfareMultiplier:1.034`, price 124c/head, net 118c |

## Documentation consulted

`README.md`, plus the non-test `lat.md` docs most relevant to the lens, read in full: `livestock.md`, `livestock-systems.md` (Welfare and husbandry; Movement, processing, and reportables; Weaning), `compliance-trade.md`, `community-welfare.md` (Animal care; Housing and pasture), `marketing-channels.md` (Direct channels), `tools.md`, `tool-domains.md`, `simulation.md`, `state-model.md`, `finance.md`. The prompt's three focus docs were read first, per section 1.
