# Mixed flower + oilseed sunflower farmer (bunches and pounds) — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The oilseed half is live: `sunflower` is a canonical crop with varieties, rotation history, shared labor, weight-denominated lots, and five accepting channels including identity-preserved/co-op settlement. The flower half cannot be instantiated — no flower crop id, no separate flower lot namespace, no stem/bunch unit — so the persona's distinguishing test (no cross-posted inventory, no wrong-enterprise lot accepted by a channel) cannot be exercised. No runtime success or diversified profit is claimed.

- **Technical support:** Partially functional. Oilseed sunflower reaches cash/NAV; flower block does not exist. See Critical MS-01…MS-04.
- **Economic viability:** Not verifiable. No fixed-seed mixed run executed; the committed whole-farm baseline is not a two-enterprise comparator and loses money on seed 1 (`README.md:3`, committed-artifact).

## Scope

`prompts/95-mixed-flower-oilseed-farmer.md` §3 stages 1–8: orientation, separate IDs, shared field and rotation, shared labor and scheduling, bunch versus pound inventory, channel separation, profit allocation, repeatability. Sunflower is an oilseed comparator only, never a cut flower; livestock, honey sale and land expansion out of scope. Seed 1 (header only, **not executed**), `standard` ruleset (`README.md:13`), default opening, 365-day horizon.

## Method and evidence labels

Prompt read in full; all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read before current `src/`; prior audits only as leads afterwards. Chain: `TOOL_REGISTRY` → schemas/aliases → availability → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants. Labels: **source-verified**, **committed-artifact**, **historical**. **Nothing runtime-probed**; no authorized probe.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 4 | 2 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Separate IDs | Not functional | [stage-2-separate-ids.md](stage-2-separate-ids.md) |
| 3 Shared field and rotation | Partially functional | [stage-3-shared-field-and-rotation.md](stage-3-shared-field-and-rotation.md) |
| 4 Shared labor and scheduling | Partially functional | [stage-4-shared-labor-and-scheduling.md](stage-4-shared-labor-and-scheduling.md) |
| 5 Bunch versus pound inventory | Not functional | [stage-5-bunch-versus-pound-inventory.md](stage-5-bunch-versus-pound-inventory.md) |
| 6 Channel separation | Partially functional | [stage-6-channel-separation.md](stage-6-channel-separation.md) |
| 7 Profit allocation | Partially functional | [stage-7-profit-allocation.md](stage-7-profit-allocation.md) |
| 8 Repeatability | Not verifiable | [stage-8-repeatability.md](stage-8-repeatability.md) |

## Top open issues

1. **MS-01 (Critical):** no flower crop id; `sunflower` is oilseed only (`schemas.ts#CROP_IDS:43-59`).
2. **MS-02 (Critical):** no flower lot-id namespace or provenance separation (`invariants.ts#assertStateInvariants:102`).
3. **MS-03 (Critical):** no stem/bunch unit, so bunch-vs-pound separation is impossible (`storage-state.ts#InventoryLotState:39`).
4. **MS-04 (Critical):** no channel gate can reject the other enterprise's lot because no flower lot can be minted.
5. **MS-05 (High):** shared labor cannot bind a flower cut distinctly from a grain harvest.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
