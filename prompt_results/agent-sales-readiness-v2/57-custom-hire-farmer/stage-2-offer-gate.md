# Stage 2: Offer gate — The custom-hire farmer

**Stage verdict: works.** Only a published offer settles, and custom work now also requires a completed machine-bound harvest work order — the prior forged-work seam is closed.

## Intent from the design docs
`lat.md/marketing-channels.md` says an offer must be published before settlement; the prompt asks whether `record_ancillary_income` settles only against that offer.

## What the current source actually does
- **runtime-probed:** `record_ancillary_income {offerId:"c1", rateCents:999999, units:999}` with no completed work order is rejected `NO_WORK_EVIDENCE` with `reason:"no completed harvest work order bound to a machine"` and `enablingTool:"harvest_field"`.
- **source-verified:** `src/farmbench/tools/registry/finance.ts:146-174` `completedHarvestWorkEvidence` requires an `operation:"harvest"`, `status:"complete"` order with a machine id; `:2090-2103` applies it before any ledger write. A posted offer alone cannot mint cash.
- **source-verified:** the listed-offer table is read from `programsState.applications` (`src/farmbench/tools/registry/finance.ts:1985-2076`); rate and units come from the published `custom_offer:` key, never from the call.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- Seed: `1`
- Observed ledger delta: cash 0; NO_WORK_EVIDENCE with named enabling tool
- Source symbols inspected: `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence`, `#NO_WORK_EVIDENCE`, `#post_custom_offer`, `#record_ancillary_income`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
