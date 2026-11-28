# Stage 2: Accepted grades — The florist-direct-bunch farmer

**Stage verdict: works.** Grade is derived from persisted lot state and off-grade bunches are blocked at the dispatcher; a caller grade label cannot upgrade a cull.

## Intent from the design docs
`lat.md/crops.md#Crops and soil#Yield and harvest` defines a cut lot before bunching; `lat.md/compliance-trade.md#Compliance and trade integrity#Certifications` may gate a direct buyer.

## What the current source actually does
- **runtime-probed:** a `cut_flowers` lot graded `cull` sent to `florist_direct` is rejected `UNACCEPTED_GRADE` with `grade:"cull"`, `accepted:["florist_a","florist_b","florist_c"]`, `cullOutlet:false`, cash delta 0.
- **runtime-probed:** adding caller `grade:"cull"` / `gradeId:"cull"` to a valid sale is rejected `VALIDATION_ERROR` at schema validation (closed input shape), so a grade alias cannot mint a premium.
- **source-verified:** `src/farmbench/tools/registry/market-channels.ts:104-132` `directSaleEffectiveGrade` reads the lot grade; `:536-589` applies `channelAcceptsGrade` and the cull rule from `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade`.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59.ts`
- Seed: `1`
- Observed ledger delta: cash 0 for cull sale and forged grade; no mint
- Source symbols inspected: `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`, `#sell_direct:536-589`, `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade`, `#CULL_GRADE`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
