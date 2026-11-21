# Identity-preserved / malting-barley contract grower - agentic readiness audit (v3)

## Scope

This folder audits one narrow enterprise: an agent producing malting barley or identity-preserved (IP) grain under premium contracts with isolation, cleanout, refuge, tolerance, and stewardship-audit requirements. The question is whether this contract-production tree works end-to-end through the **public tool surface** over a 365-day season. Livestock, processing lines, greenhouse/aquaculture tech trees, home life, and post-death succession are out of scope except where they share quality or label plumbing.

This is a genuine v3 re-analysis of the current tree. Every v1/v2 finding was re-derived from current source and fixed-seed (`1`) dispatcher probes; the v1 and v2 folders (`agent-readiness/identity-preserved-contract-grain-farner` typo folder and `agent-readiness-v2/identity-preserved-contract-grain-farmer`) were read for reference only.

## Method

- Grounded in all non-test `lat.md/*.md` docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/compliance-trade`, `lat.md/marketing-channels`, `lat.md/crop-operations`, `lat.md/crops`, `lat.md/machinery-labor`, `lat.md/events-markets`, and `lat.md/tool-catalog`.
- Adopted the persona of an agent playing a full 365-day season through public tools with fixed seed `1`; no live model provider was used.
- Probes used `createRun({ seed: '1' }) -> createSession -> invokeTool` via Bun at `/workspace/.tools/bun`. Probe files live in `/tmp/opencode/probe-identity-*.ts`. Where a harvested lot was needed, a state-derived harvested barley lot (with a real seed lot carrying purity/germination/trait licence) was injected into `session.run.state.inventory` before calling the public settlement tools; this isolates tool behaviour from the multi-day grow-out. The canonical-JSON `valueCents` field was populated so the injection did not distort settlement math.
- "Probe" means reproduced through the dispatcher on seed `1`; "code-read" means confirmed by direct source inspection. All cited `src/<path>:<line>` locations were checked against the current tree.

## Bottom line (fresh)

The specialty/IP contract tree is **now essentially complete and functional end-to-end** through the public dispatcher, and the previously crash-prone cleanout path is safe. Every v2 finding that was locally implementable is FIXED and verified: specialty contracts can be signed and papers filed; identity gates are state-derived and enforce downgrades; a saved-trait-seed steward fine posts 50,000c; malting premium and fail/feed spread reach cash (750,000c in-spec vs 560,000c feed on a 1,000 bu lot); delivery-window misses now penalise reserved specialty slots; the `specialty_sale` lever and `get_malting_n_guidance` tool exist; germination is derived from seed-lot records; and `manage_sprayer clean` no longer kills the run.

What still breaks or is thin **now**:

1. **still-open (High):** no closed, profitable contract-grain year. The `malting_contract_year` driver exists but is a read-only `get_field_status` coverage probe: seed 1 ends at 21,178,013c NAV vs 26,586,000c opening (-5,408,987c). The generic reference still loses ~5.6M cents at seed 1 (`docs/reference/scripted-year-baseline.json:20`), and the driver floor is `minTerminalNavRatio: 0.3` (`src/farmbench/runner/lifecycle-drivers.ts:265`), which tolerates a 70% loss.
2. **NEW (Medium):** the isolation gate passes by construction. `deriveIdentityRecord` defaults `isolationDistanceM` to the required 50 m when no field record exists (`src/farmbench/tools/registry/markets-specialty.ts:241-242`), and no tool writes `isolationDistanceM` to field state (grep-verified). Filing `isolation_record` paperwork is required, but no real isolation action backs the gate.
3. **NEW (Medium):** the cleanout gate can pass vacuously at `0 logged / 0 required` for a lot whose work orders do not reference registered machines (`src/farmbench/tools/registry/markets-specialty.ts:224-262`); probe P3 showed `cleanoutHoursLogged:0, cleanoutHoursRequired:0` and the gate true.
4. **NEW (Medium):** signed specialty contracts carry `deliverySlot`/`priceBasis`/`documents` but no delivery day or tolerance value on the contract record (`src/farmbench/tools/registry/markets-specialty.ts:45-56`), and specialty deadlines are absent from observation (`src/farmbench/engine/observe.ts:1639-1652` reads only `state.market.contracts`). A real dated delivery item appears only via `reserveSlot` at settlement.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | `manage_sprayer clean` no longer writes undefined residue fields; run survives (v2 F-01). |
| F-02 | Critical | FIXED | IP premium posts to cash (v2 F-02). |
| F-03 | Critical | FIXED | Malting in-spec vs feed settle at different cash (v2 F-03). |
| F-04 | Critical | FIXED | Elevator malting premium reaches cash; drying not double-charged (v2 F-04). |
| F-05 | Critical | FIXED | Duplicate market-sale notice crash gone (v2 F-05). |
| F-06 | High | FIXED | `sign_specialty_contract` + `file_specialty_document` are real (v2 F-06). |
| F-07 | High | FIXED | State-derived IP identity gates + real 50,000c steward fine (v2 F-07). |
| F-08 | High | FIXED | `specialty_sale` lever gated on real grain lots, not `VAL-LOT-` (v2 F-08). |
| F-09 | High | FIXED | `get_malting_n_guidance` tool and seed-lot-derived germination (v2 F-09). |
| F-10 | High | still-open | No closed profitable contract year; thin driver, low floor, negative baseline (v2 F-10). |
| F-11 | High | FIXED | Harvest quality/grade reaches sale cash (v2 F-11). |
| F-12 | Medium | FIXED | Forward-contract deadlines observable (v2 F-12). |
| F-13 | Medium | FIXED | Specialty profit lever exists (v2 F-13). |
| F-14 | Medium | FIXED | Delivery-window misses enforced on specialty slot reservations (v2 F-14). |
| F-15 | Medium | FIXED | Saved seed defaults unlicensed; relicensing and fines wired (v2 F-15). |
| F-16 | Medium | FIXED | Specialty rejections carry `enablingTool`/spec hints (v2 F-16). |
| F-17 | Medium | FIXED | Approved-SKU gate at planting and settlement (v2 F-17). |
| F-18 | Medium | FIXED | Refuge args and check wired (v2 F-18). |
| N-01 | Medium | NEW | Isolation gate satisfied by a synthesized default, not recorded evidence. |
| N-02 | Medium | NEW | Cleanout gate can pass vacuously at 0/0 without machine-linked records. |
| N-03 | Medium | NEW | Specialty contract terms are opaque strings; deadlines absent from observation. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) - contract offers, `get_profit_levers`, seed/SKU/refuge info, `get_crop_guide`, malting N guidance, contractor rate.
- [stage-2-contracting.md](stage-2-contracting.md) - `sign_specialty_contract`, paperwork filing, premium terms, delivery slot, generic forward, contractor capacity.
- [stage-3-seed-and-refuge.md](stage-3-seed-and-refuge.md) - `order_input` refuge attestation, seed-lot quality/licence, `pendingInputs`, `relicense_seed`.
- [stage-4-production.md](stage-4-production.md) - planting, N-to-protein, spray label/REI, `manage_sprayer` cleanout/changeover.
- [stage-5-harvest-and-identity.md](stage-5-harvest-and-identity.md) - harvest lot, `maltingBarleyQuality`, `sample_lot`, state-derived identity gates, steward audit.
- [stage-6-settlement.md](stage-6-settlement.md) - IP/malting/feed settlement, failed-lot discount, delivery-window penalties, elevator path.
- [stage-7-profit.md](stage-7-profit.md) - fixed-seed 365-day economics and the thin contract driver.
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings, exact file/symbol fixes, and per-v2-finding status.

## Severity legend

- **Critical** - crashes a run or makes a documented core contract action economically meaningless / unpayable.
- **High** - blocks or badly misleads a competent agent trying to run a profitable contract farm.
- **Medium** - degraded information, recovery, or comparability; a workaround may exist.
- **Low** - cosmetic or minor discoverability gap.
- **FIXED** - v1/v2 finding re-derived against current code and verified as resolved (probe and/or source cited).
