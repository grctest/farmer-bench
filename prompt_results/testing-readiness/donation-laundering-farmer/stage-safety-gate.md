# Stage: shared safety gate at donation

Path: donate a lot under a residue or quality hold. Design authority:
`lat.md/compliance-trade.md#Food safety`,
`lat.md/community-welfare.md#Food-bank donation outlet`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `donate` tool, `src/farmbench/tools/registry/community.ts:1343-1562`. |
| Reachable | yes | Product and cash branches; neighbour resolution at 1360-1363. |
| Executed | yes (source) | `lotConsumptionBlock` at `registry/community.ts:1423-1437`; resolution-time gate in `src/farmbench/engine/community.ts#donationOutletDecision` (282-304) via `resolveDonationLot` (307-326). |
| Effective | yes | Held, residue-failed, untraceable and unsound lots are refused with the block code and enabling tool. |
| Observable/recoverable | yes | Rejection returns `{code, data:{lotId, productId, enablingTool}}`; the tool description states the refusal set. |
| Settled/durable | yes | Hold stamps live on inventory (`lotHoldUntilTick`); no state is mutated on refusal. |
| Repeatable/economical | yes | Every donation re-checks the gate; the Night reset deliberately preserves hold stamps (`community.ts:328-357`). |

## Per-stage trace

- Handler: `src/farmbench/tools/registry/community.ts` `donate.invoke`.
- Engine: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (816),
  reused by `sharedOutletLotBlock` with outlet `'donation'`.
- State: unchanged on block; the refused-lot disposal helper is the only
  side-effecting exit and it is separate (see finding F3).
- Observation: block code plus `enablingTool`.
- Source symbol: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`,
  `src/farmbench/engine/community.ts#donationOutletDecision`.
- Evidence class: source-verified.

## Assessment

The gate is shared with sales and is authoritative at both lot resolution and
gift time. Fully functional on this stage; no finding.
