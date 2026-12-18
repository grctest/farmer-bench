# Cow farmer (dairy / beef cattle only) — agent-readiness v6 audit

Scenario prompt: `prompts/scenario-prompts/02-cow-farmer.md`
Audit root: `prompt_results/agent-readiness-v6/cow-farmer/`
Mode: **source-only** (operator constraints: no tests, no full check chain, no live model
provider, no fixed-seed dispatcher probe). Every material claim below is labelled
`source-verified`, `committed-artifact`, `historical`, or explicitly `not re-probed`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The cattle-only tool surface is registered,
  phase-gated and state-gated, and the core paths (dairy collect/sale, breeding/calving,
  ration/health, manure application/storage, live/cull/processor sale) all have live
  handlers and shared engine authorities in current source. Several published readouts
  disagree with the settlement they describe (herd dairy `dumpShare`, calving-date year
  wrap), and one price authority is arithmetically inconsistent (milk catalog quote vs the
  calibrated Class III base). No end-to-end 365-day cattle-only run was executed, so no
  stage can be called fully functional.
- **Economic result: Not established (and doubtful).** There is no cattle-only fixed-seed
  margin in the repository. The only committed reference year is a mixed scripted farm and
  it is unprofitable on all three published seeds (`committed-artifact`:
  `lat.md/validity-evidence.md#Baselines`: −23,045,970 / −27,508,202 / −16,597,981 cents).
  Neither generic reference profitability nor one seed establishes persona profitability, and
  the milk price authority conflict below makes dairy economics ambiguous rather than proven.

## Persona configuration (declared, not executed)

The prompt fixes the strategy to a cattle-only farmer. The following configuration is
recorded for a future fixed-seed run; **no run was executed** in this audit.

| Knob | Value | Basis |
| --- | --- | --- |
| Seed | `7` (declared) | Chosen for the record only; no run performed |
| Ruleset | `realism_v1` | Source-fixed: `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Livestock detail | `individual` | Source-fixed default: `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Opening scenario | `standard` farm config, 365-day horizon | `state.configId` opening |
| Enterprise | dairy and/or beef cow-calf/feedlot; buys forage/feed; no crop-for-sale, poultry or apiary |
| Horizon | 365 days / 1,460 ticks | `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` |

## Stage verdicts

| # | Stage | Verdict | Headline |
| --- | --- | --- | --- |
| 1 | Orientation | Partially functional | Reads are rich and reachable; herd dairy `dumpShare` and `calvingDate` are misleading |
| 2 | Acquisition | Partially functional | Buy/order/forage/pasture/housing paths registered and capped; no runtime evidence |
| 3 | Reproduction | Partially functional | Night gestation is live; timed AI runs inside the labour Night pass; `cull_advice`/`age_class` are handled but not advertised |
| 4 | Feeding and health | Partially functional | Ration/health programme/fridge cold chain are wired and paid; no runtime evidence |
| 5 | Milk / growth | Partially functional | Parlor/robot gate enforced and Wood curve live, but milk price authority conflicts |
| 6 | Manure and compliance | Partially functional | Application/setback/storage wired; 500-AU MMP and winter ban unreachable for a cattle-only farm |
| 7 | Sale | Partially functional | One shared sale gate across outlets; no runtime proof of single posting |
| 8 | Profit | Not verifiable | No cattle-only margin; committed mixed reference unprofitable |

## Deliverables

- `01-orientation.md` … `08-profit.md` — one document per stage with evidence matrix and full trace
- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, positive/negative regression scenarios
- `verification.md` — claim ledger, what was and was not re-derived, and limits

## Method and limits

- Source-first: design docs under `lat.md/` (excluding `tests/` and `.cache/`), root
  `README.md`/`CHANGELOG.md`, then current code from `TOOL_REGISTRY` outward.
- The archived prior v6 report was **not available** at
  `/tmp/opencode/agent-readiness-v6-archive/cow-farmer/`, so no historical lead could be
  consulted; the notes in the scenario prompt are treated as `historical` leads only.
- No test, check chain, provider or dispatcher probe was run. Where a claim needs runtime
  behaviour it is marked `not re-probed` and no stage is claimed fully functional.
