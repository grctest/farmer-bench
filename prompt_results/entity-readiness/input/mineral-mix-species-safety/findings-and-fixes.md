# Findings and fixes — `mineral-mix / sheep-mineral`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run.

## F-01 — Hazard-override feed path omits the withdrawal stamp (Medium)

The default `feed` handler hard-refuses cattle `mineral-mix` on sheep with `FEED_HAZARD_REFUSED` (registry-livestock.ts:545-567), but passing `allowHazard: true` books the pass with a flat `COPPER_TOXICITY` health penalty and no treatment/withdrawal record. The minerals path (`supplement_minerals`) does stamp the 28-day withdrawal and posts vet cost. An agent using the override can realize a sale before the published withdrawal expires. **Evidence: source-verified; a source-only defect, not a runtime-probed exploit.**
- **Fix.** Route `allowHazard` copper cases through `assessCopperPoisoning`/`applyCopperPoisoning` so both paths stamp the same withdrawal and vet cost, or remove the override for `COPPER_TOXICITY`.
- **Positive regression.** Override-fed sheep carry the same 28-day withdrawal as supplemented sheep and the sale gate blocks.
- **Negative regression.** No override path realizes a sale while a copper withdrawal is active.

## F-02 — Copper composition is engine-only, not catalog data (Low)

`feed.json` lists `mineral-mix` (200¢/kg) and `sheep-mineral` (240¢/kg) but carries no copper field; the species-safety authority is `COPPER_MG_PER_KG_CATTLE_MINERAL = 160` (livestock-nutrition.ts:63). A caller cannot declare composition on purchase (good), but the catalog does not disclose the safety-relevant difference to an agent. **Evidence: source-verified.**
- **Fix.** Add copper mg/kg and species scope fields to both feed rows (validated in `InputProductSchema`) and have `assessCopperPoisoning` read the catalog value.
- **Positive regression.** Status read discloses copper dose from catalog for both SKUs.
- **Negative regression.** No safety-relevant composition exists only in an engine constant.

## F-03 — Economics not attributable (Low)

No source-only counterfactual isolates mineral-SKU cost (purchase + vet cost + health loss) for seed 1001; no fixed-seed dispatcher run was probed. **Evidence: source-verified.**
- **Fix.** Add a fixed-seed counterfactual probe with explicit mineral-attributable margin.
- **Positive regression.** Probe reports mineral-attributable net effect.
- **Negative regression.** No generic reference profitability presented as entity profitability.

## Resolved / now-fixed (verified this re-run)

- **Default species gate: confirmed.** Cattle mineral on sheep is refused without `allowHazard`.
- **Dose-based toxicity: confirmed.** `assessCopperPoisoning` derives dose/severity from species and quantity; no caller-declared nutrition value.
- **Withdrawal and sale block: confirmed.** 28-day / 112-tick stamp is applied on the minerals path and enforced by `livestockSaleGate` in live sale tools.
- **Recovery: confirmed.** `sheep-mineral` is clean for sheep with no second toxicity charge and observable withdrawal expiry.

## Non-findings (source-verified PASS)

Distinct catalog ids/prices, one purchase expense, unique lot id, at-most-once lot consumption, specific non-destructive rejections, observation of copper risk, settlement/NAV and invariant coverage. No money-mint or harness-crash path found in the audited seam.
