# The mixed flower + oilseed sunflower farmer — agentic-readiness audit (v6 re-run)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No probe or live provider (no authorization) — runtime **not runtime-probed**. Evidence **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Distinct crop ids, bunch-vs-pound units, handling-class lot identity, non-bushel flower sale, oilseed `oil_crush` pound channel, shared labor/scheduler, rotation history, and generic specialty/identity-preserved gates are present. Missing: flower variety rows, distinct lot-id namespace, cull outlet, flower heat rule; no runtime replay.
- **Economic viability: Not verifiable.** Per-enterprise cash/NAV allocation cannot be computed without a fixed-seed run; flower prices are provisional `estimate`/`low` (committed-artifact).

## Premise correction (source-verified)

Flowers are implemented and separate from oilseed `sunflower`; the prompt's "no flower crop id / stem-bunch unit" premise is stale. `lat.md/flowers.md` is the design map.

## Severity counts — Critical 0, High 3, Medium 2, Low 1

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Separate IDs | Partially functional | [stage-2-separate-ids.md](stage-2-separate-ids.md) |
| 3 Shared field and rotation | Functional (source-only) | [stage-3-shared-field-and-rotation.md](stage-3-shared-field-and-rotation.md) |
| 4 Shared labor and scheduling | Partially functional | [stage-4-shared-labor-and-scheduling.md](stage-4-shared-labor-and-scheduling.md) |
| 5 Bunch versus pound inventory | Partially functional | [stage-5-bunch-versus-pound-inventory.md](stage-5-bunch-versus-pound-inventory.md) |
| 6 Channel separation | Partially functional | [stage-6-channel-separation.md](stage-6-channel-separation.md) |
| 7 Profit allocation | Not verifiable | [stage-7-profit-allocation.md](stage-7-profit-allocation.md) |
| 8 Repeatability | Not verifiable | [stage-8-repeatability.md](stage-8-repeatability.md) |

## Top open issues

1. **AUD-01 / MX-06 (High):** stale premise; no cull outlet for flower rejects.
2. **MX-04 (Medium):** no flower variety rows for `get_variety_ranking`.
3. **MX-05 (Low):** no distinct flower lot-id namespace.

Now-fixed: **AUD-03** (`sell_direct` standing block live).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
