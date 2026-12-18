# Gate 6 — Observable and actionable (`sunflower_flowers`)

Verdict: **Partial** (source-verified; runtime not re-probed). Cause, severity, affected ids and
deadlines are readable for heat, frost, cooler, expiry and demand, but the `hold_flowers`
recovery hint points at an incompatible tool (F4), there is no hive-shortfall or
cut-window-closing alert (F10), and the irrigation peak is not published for this crop (F12).

## Trace tuple

- **Public tool/action and schema.** `get_field_status`, `get_observation`,
  `get_flower_enterprise_budget`, `get_inventory`, `get_notices`, `get_crop_guide`,
  `manage_storage action=hold_flowers`, `sell_direct`, `settle_florist_demand`.
- **Registration/availability predicate.** Read tools are phase `'*'`; mutation tools `M/A/E`.
- **Handler.** `tools/registry/observability.ts#observabilityToolEntries`,
  `tools/registry/observe.ts#observeToolEntries`,
  `tools/registry/diversification.ts` (order 136.5), `storage.ts` (order 25).
- **Engine mutation.** None for reads; `holdFlowers` writes cooler setpoints on a successful hold.
- **Scheduler/Night caller.** `observe-alerts.ts` projections; `labor-system.ts:534` Night
  notices; `agronomy.ts` heat/frost stamps.
- **Persisted state.** Stand stage/GDD/`floweringHotDays`/`frostDamagePct`;
  lot grade/vase life; cooler condition; `flowerDemand.settlements`.
- **Observation/alert.** Field status: stage, GDD, `flowerCutting`, `pollinationPct`,
  yield limiters, `floweringHotDays`; heat alert `crop:flowering_heat:<field>` with the factor
  and `irrigate_field` remedy; frost harvest gate from the 2 °C hardiness entry (the
  provisional-hardiness disclosure list is read only by perennial blocks, so no annual flower
  readout discloses it); cooler alerts `flower_cooler:<id>:COOLING_REQUIRED` and
  `flower_capacity:<id>:COOLER_FULL`; unit-refusal alert `flower_unit:<lot>:NON_BUSHEL_LOT`;
  Night notices `FLOWER_EXPIRY_DEADLINE`, `FLOWER_EXPIRED`, `FLOWER_SETTLEMENT`; the budget
  publishes margin, cull share, demand cap/settled/headroom and
  `enablingTools: ['manage_storage action=hold_flowers', 'sell_direct']`.
- **Recovery action.** Hive, irrigation, N, hold/re-cool, cooler repair, cull exit.
- **Buyer/disposal gate.** Florist/cull channels, annual cap, paid disposal.
- **Ledger/NAV settlement.** Reads only; the budget reconciles to the same postings.
- **Exact source symbols.** `observe-alerts.ts#flowerCoolerAlerts` (2666),
  `#fieldDecisionProjection` (3430-3482), `#resolveEnablingTool` (4609);
  `enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES`;
  `flower-enterprise.ts#flowerEnterpriseObservation` (927),
  `#FLOWER_EXPIRY_WARNING_DAYS` (972), `#advanceFlowerEnterpriseNight` (980);
  `water-rights.ts#irrigationWindowAdvice` (957).
- **Evidence class.** source-verified.

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes | Yes | Partial | Yes — heat/frost/status | Yes | Yes | Yes |
| Stand | Yes | Yes | Yes | Partial | Partial — no cut-window-closing alert | Yes | Yes | Yes |
| Bunch lot | Yes | Yes | Partial | Yes | Yes — expiry notices | Partial — alias misdirects (F4) | Partial (F7) | Yes |
| Rotation/outlet | Yes | Yes | Partial | Yes | Yes — headroom/cull share | Yes | Yes | Yes |

## Gaps

- **F4:** the cooler alert says "hold flowers with hold_produce"; `hold_produce` returns
  `NON_PRODUCE_CROP` for `sunflower_flowers` because only `handling_class: 'produce'` profiles
  are accepted. The working action is `manage_storage action=hold_flowers`.
- **F10:** no alert is emitted at flowering when effective hives are below
  `acres × 0.5`; the shortfall shows only as a lower `pollinationPct`. No alert names the
  closing cut window either; the readiness gate simply refuses after day 25.
- **F12:** `IRRIGATION_STAGE_WEIGHTS` has no `sunflower_flowers:flowering` row, so the
  irrigation-window readout reports `inPeakWindow: false` at the catalog's declared water peak.
- The `flower_unit` alert's enabling tool is `sell_product`, which redirects raw crop lots to
  `sell_spot`/`sell_direct`; the redirect is correct but the hint is indirect.
