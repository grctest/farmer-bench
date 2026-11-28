# Stage 6 — Certification gates

**Works (source-verified + runtime-probed).** A channel with `requires_certification` is checked against `activeCertifications` before quantity/price/lot work (`src/farmbench/tools/registry/market-channels.ts:425-447`). If the certification is not active the tool returns `CERTIFICATION_REQUIRED` with no state mutation. `get_market_channels` at seed 1 showed `food_hub` with `requires_certification: local_csa` and `gateSatisfied:false`, while ungated channels showed `true`, proving the gate reads real catalog/state.

The certification authority is `lat.md/compliance-trade.md`; `apply_certification` is the enabling tool listed in the dispatcher tool set.

**Broken / missing (finding F-02, LOW).** The rejection data at `:439-446` contains only `channel` and `required`. Other gate rejections in the same tool include an `enablingTool` (e.g. `:730-744` for honey withdrawal/residue). An agent told "CERTIFICATION_REQUIRED / local_csa" has no machine-readable next action in the response.

**Fix.** Add `enablingTool: 'apply_certification'` and `certificationId: channel.requires_certification` to the `CERTIFICATION_REQUIRED` data block at `market-channels.ts:442-445`.

Grounding: `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md#Enabling tools`.
