# Stage 2 - Accepted grades

**Status: works for the `florist_direct` grade gate; dead/missing for `flower_cull`.**

The channel's `accepted_grades` list must be the single authority, the lot's grade must be
state-derived, and an off-grade bunch must be blocked rather than priced as a top-grade
bunch.

## Catalog facts (source-verified)

- `src/farmbench/catalog/data/markets/markets.json:101-116` - `florist_direct` accepts
  `["florist_a","florist_b","florist_c"]`, unit `bunch`, capacity 2400/day, labour 2
  min/bunch, premium 18.
- `src/farmbench/catalog/data/markets/markets.json:118-132` - `flower_cull` accepts only
  `["cull"]`, unit `bunch`, capacity 900/day, premium -60.

## Probe P2 (on top of P0)

```sh
bun -e "$(cat <<'EOF'
# ...P0...
const goodQuality = { /* as in stage 1 */ };
const lot = mkLot('FL-CULL', 20000, 'cull', goodQuality);
const s1 = createSession({ ...run, state: { ...run.state, structures: [...run.state.structures, cooler], inventory: [...run.state.inventory, lot] } });
const toFlorist = await invokeTool(s1, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-CULL' });
console.log('CULL_TO_FLORIST', JSON.stringify(toFlorist));
const s2 = createSession({ ...run, state: { ...run.state, structures: [...run.state.structures, cooler], inventory: [...run.state.inventory, lot] } });
const toCull = await invokeTool(s2, 'sell_direct', { channel: 'flower_cull', crop: 'cut_flowers', quantity: 10, lotId: 'FL-CULL' });
console.log('CULL_CHANNEL', JSON.stringify({ ok: toCull.ok, code: toCull.code, message: toCull.data?.message }));
EOF
)"
```

## Observed (seed `1` and `2`)

```
CULL_TO_FLORIST {"ok":true,"code":"OK","data":{"lotId":"FL-CULL","disposedBunches":100,
  "grade":"cull","costCents":2500,"disposal":true}}
CULL_CHANNEL {"ok":false,"code":"HARNESS_ERROR",
  "message":"tool sell_direct returned unregistered result code UNSOUND_LOT"}
```

Ledger delta: the florist attempt posts a 2,500c disposal (100 bunches x 25c) and removes
the lot; the cull-channel attempt posts nothing and leaves the lot.

## Source symbols inspected

- `src/farmbench/tools/registry/market-channels.ts#sell_direct` - `gradeOf` uses
  `directSaleEffectiveGrade` -> `persistedFlowerSaleGrade` (`:667-668`); `gradeAccepted`
  checks `isCullChannel` and `channelAcceptsGrade` (`:669-681`); an unaccepted grade is
  routed to `disposeRefusedLotForForcedSale` before any `UNACCEPTED_GRADE` return
  (`:763-796`).
- `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` - stamped lot grade,
  else the flower-quality snapshot, else `cull` (`:235-249`).
- `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` - `cull` is in
  `UNSOUND_LOT_GRADES` (`:530-539`) and returns `UNSOUND_LOT` (`:608-614`).
- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (`:706`) and
  `#DOMAIN_REJECTION_CODES` (`:718`) - neither contains `UNSOUND_LOT`.

## Defects

1. **The cull outlet cannot move its only accepted grade.** `sell_direct` to
   `flower_cull` resolves a cull lot, passes the grade gate (cull is accepted), then the
   shared food-safety gate refuses it as `UNSOUND_LOT`. Because that code is not
   registered in the tool result vocabulary, `requireToolResultCode` throws and the
   dispatcher reports `HARNESS_ERROR` - a domain refusal mislabelled as a harness bug
   (both seeds).
2. **Off-grade flower attempts destroy the lot while returning `OK`.** Offering 10
   `florist_c`-equivalent (here `cull`) bunches to `florist_direct` disposes the entire
   100-bunch lot at 2,500c and returns success with `disposal: true`. An agent retrying
   after a typo loses its inventory. The accepted-grade gate itself is state-derived and
   caller labels are ignored.

## Fixes

- Register `UNSOUND_LOT` in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` so it stays a
  domain rejection (this is the root classification bug and affects every outlet that
  returns it).
- Give the dedicated cull channel a lawful path: a cull/disposal outlet should settle
  through the paid disposal authority (or be exempt from the unsound-grade refusal because
  it is the declared disposal channel) and report an explicit code, never `OK` with
  silent destruction.
- Return `UNACCEPTED_GRADE` from `sell_direct` with an explicit `dispose` option rather
  than disposing as a side effect of a normal sale attempt.
