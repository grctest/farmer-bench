# Grain-bin dust fire — agent-readiness audit (re-audit)

Lens: hot humid grain and bin dust-fire or mycotoxin risk, with cooling and drying as the
edge. Persona: an AI agent running one fixed-seed 365-day season through the public tool
surface (no live model provider). This is a static re-audit after remediation: `lat.md`,
`README.md` and `src/` were read and searched; **no tests, check chain or season simulation
were run** (operator compute limit).

**Verdict: READY-WITH-GAPS** (no Critical; 2 High). Since the previous audit the seeded Night
dust explosion, the pre-entry dust-fire readout and two paired bin lenses have all landed.
What remains broken: a smoke-damaged lot can be re-priced upward as `sample`, the dust
refusal/cleanup loop is unreachable from the tool surface, and the oxygen probe still has no
writer.

Open findings: 17 (2 High, 7 Medium, 8 Low), of which 2 are previous findings still present
(F2 oxygen probe → M1, F4 flat loss share → L1). Previous findings resolved: F1, F3, F5.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Bin reads expose moisture, gates, dust-fire risk; dust load and entry history are invisible. |
| 2 | Risk score | [02-risk-score.md](02-risk-score.md) | `binDustFireRisk` is state-derived mycotoxin × humidity; temperature basis varies. |
| 3 | Entry gating | [03-entry-gating.md](03-entry-gating.md) | Confined-space gate is hard; oxygen probe and structure dust gate are not wired. |
| 4 | Dust-fire loss | [04-dust-fire-loss.md](04-dust-fire-loss.md) | Entry loss is ledger-posted and smoke-stamped; a seeded Night explosion also exists. |
| 5 | Mycotoxin and spoilage | [05-mycotoxin-and-spoilage.md](05-mycotoxin-and-spoilage.md) | Wet-bin spoilage settles at Night; humid aeration can rewet for free. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Smoke damage has a canonical 35% band, but the sample cap can outrank it. |
| 7 | Profit | [07-profit.md](07-profit.md) | Paired bin lenses exist but are declarative lot proxies, not season runs. |

See [findings-and-fixes.md](findings-and-fixes.md) for the full findings and exact fixes.

## Prompt claim verification (vs current `src/`)

| Claim | Result |
|---|---|
| `MAX_DRYING_AIR_TEMP_C` exists | Verified (`drying.ts:1893`); effectively unexercised for grain (M7). |
| `INVENTORY_CARRY_RATE_PER_DAY` exists | Verified (`finance-system.ts:59`), charged only under active supply shocks (lines 62-81, 188). |
| `warehouseReceiptKey` exists | Verified (`lender.ts:164`), live through `record_warehouse_receipt` (`finance-credit.ts:1362-1402`) and collateral (line 243). |
| Changed files: drying, storage-logistics, market-system, crop-quality | Partly. The working-tree diff touches `drying.ts`, `market-system.ts`, `crop-quality.ts`, `tools/registry/storage.ts`; `storage-logistics.ts` has no diff. |
| "Smoke-damage grade overwrite is resolved" | **Partially.** Aging ladders leave `smoke_damaged` alone, but `effectiveGradeForLot` and `binGradeAfterMixing` can replace it with the cheaper `sample` grade (H1). |
| "Hard entry gate, ledger loss, single discount authority remain live" | Verified (see findings). |
| "No seeded Night dust-fire event" | **Contradicted**: `applyStorageNightTail` → `applyStorageExplosion` is a seeded Night ignition (`infrastructure-assets.ts:2276-2462, 3371-3381`). |
| "The oxygen probe has no writer" | Verified (M1). |

## Evidence labels

**source-verified** = read in this checkout · **committed-artifact** = committed doc/artifact ·
**runtime-probed** = executed here (**none**) · **historical** = CHANGELOG/lat.md past change.
