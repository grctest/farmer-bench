# Findings and fixes — The tax-aware farmer

All findings are **source-verified** against current `src/farmbench` (no tests,
no runtime dispatcher probe, no live provider). Severity follows the prompt:
Critical = core-loop blocker / state corruption / harness crash / money mint;
High = advertised capability dead, materially misleading, economically
exploitable or major compliance gap; Medium = partial mechanic, hidden state or
material agent friction; Low = localized schema/document/helper drift.

Counts: **High 5** (TAX-01, TAX-05, TAX-06, TAX-07, TAX-08), **Medium 1**
(TAX-09), **Low 1** (TAX-11). No Critical finding: the defects are exploitable
deduction/compliance gaps and dead capabilities, not direct cash minting or an
unconditional harness crash of the main path.

---

## TAX-01 (High) — The agent cannot choose expense-versus-depreciate or an asset cost

- **Evidence (source-verified).** `src/farmbench/tools/registry/finance-tax.ts#set_tax_election`
  (105–156) reads `assetClass`, `expensingLimitCents`, `assetCostCents` and calls
  `tax.ts#applyTaxElection` (305–377). `applyTaxElection` only appends
  `tax_election:<year>:<class>` to `programsState.applications` (336–368); it
  echoes both caller numbers in `ignoredArgs` (315–322). `tax.ts#taxElectionState`
  (182–212) fixes `expensingDeductionCents = section179DeductionCents(basis)`
  (`calibrated-finance.ts:448–455`, cap 122,000,000c) and computes depreciation
  from that remainder. No public mutation writes an `expensing`/`depreciate`
  choice or an asset cost; `get_tax_forms`'s `assetClass` is a read-only what-if
  (`finance-filings.ts:110–125`). The only electable dimension is one of
  `machinery|grain_bin|single_purpose_structure` (MACRS life 7/10/10). This is
  the carried-over "TAX-01 remainder" from the prompt, re-verified as open.
- **Why High.** The persona's whole edge is election timing; the central
  expense-versus-depreciate lever is absent, so the advertised tax tree is
  materially narrower than described.
- **Exact fix.** Add a persisted per-year election field, e.g.
  `FarmState.finance.taxTreatment: 'expense' | 'depreciate'` written by a new
  validated `applyTaxElection` branch keyed
  `TAX_TREATMENT_PREFIX + clock.yearIndex`, and have `taxElectionState` use it to
  set `expensingDeductionCents` to 0 when `depreciate` is chosen (depreciation
  then applies to the full recorded basis). If an asset-cost election is
  intended, accept `assetCostCents` only when `≤ recordedPurchaseBasisCents(state)`
  and persist it under the asset's `tax_basis:<id>` key instead of echoing it;
  otherwise remove the misleading arguments from the tool description and
  provider schema. Update `calibrated-finance.ts#CALIBRATED_TAX` docs to state
  that §179 is mandatory at the cap absent the new election.
- **Positive regression.** With basis 200,000,000c, call
  `set_tax_election({assetClass:'machinery', treatment:'depreciate'})`; assert
  `expensingDeductionCents === 0`, `depreciationCents` computed on 200,000,000c,
  and the marker persists across a tick.
- **Negative regression.** Call `set_tax_election({assetCostCents: 999_999_999})`
  on a farm with 200,000,000c basis; it returns a registered domain rejection,
  no marker/basis is written, and the previously recorded election is unchanged.

## TAX-05 (High) — `set_tax_election` rejections surface as `HARNESS_ERROR`

- **Evidence (source-verified).** `tax.ts#TaxElectionApplyResult.code` (290–297)
  is one of `OK|NO_BASIS|INVALID_ASSET_CLASS|ALREADY_ELECTED|UNSUPPORTED_ELECTION`;
  `finance-tax.ts:132–142` returns `result.code` verbatim. A full scan of
  `src/farmbench/tools/tool-codes.ts` finds none of these four strings in
  `TOOL_RESULT_CODE_LITERALS` (starts 135), `BOUNDARY_RESULT_CODES` (72–88),
  `DOMAIN_REJECTION_CODES` (718+) or `core/errors.ts#ERROR_CODES`.
  `dispatcher.ts#invokeToolCore` (1575–1588) calls `isKnownToolCode(result.code)`;
  on false it pushes a harness error and returns `HARNESS_ERROR`. Thus every
  rejection of the tax-election tool is scored as a harness fault rather than a
  domain rejection. Independently reported as ACC-H4 in
  `prompt_results/entity-readiness/contractors/accountant/findings-and-fixes.md`.
- **Why High.** Harness faults can invalidate/replace attempts; a correct agent
  that elects twice in a year or elects before buying assets is penalized as a
  harness failure.
- **Exact fix.** Add `'NO_BASIS'`, `'INVALID_ASSET_CLASS'`, `'ALREADY_ELECTED'`,
  `'UNSUPPORTED_ELECTION'` to `TOOL_RESULT_CODE_LITERALS` and to
  `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts`; keep the
  `ToolResultCode` literal union in sync. Optionally add a
  `LEGACY_TOOL_CODE_ALIASES` mapping only if a canonical family is desired — the
  codes should remain distinct so the agent can branch on the exact reason.
- **Positive regression.** `set_tax_election` on a farm with no recorded basis
  returns `NO_BASIS`; `isKnownToolCode('NO_BASIS') === true`,
  `toolStatusForCode('NO_BASIS') === 'rejected'`, and
  `session.harnessErrors` stays empty.
- **Negative regression.** Two `set_tax_election` calls in one crop year: the
  second returns `ALREADY_ELECTED` with unchanged `programsState.applications`
  and no harness fault; an invalid class returns `INVALID_ASSET_CLASS` with no
  marker.

## TAX-06 (High) — Selling equipment doubles the recorded tax basis

- **Evidence (source-verified).** `buy_machine` records basis under the generated
  machine id via `equipment-acquisition.ts#buyMachine` → `tax.ts#recordPurchaseBasis`
  (`tax.ts:55–71`, `equipment-acquisition.ts:60–74`, key `tax_basis:M-1`) while
  posting `Equipment purchase <equipmentId>` (`machinery.ts:1250–1267`).
  `sell_machine` removes the machine but never clears `tax_basis:M-1`
  (`equipment-acquisition.ts#sellMachine` 77–99). At the next Night,
  `tax.ts#recordPurchaseBasesFromLedger` (539–578) sees the old purchase posting;
  its skip condition only holds while a machine with that `equipmentId` is still
  in the fleet (568–574), so after the sale it writes a second basis under
  `tax_basis:<equipmentId>`. `tax.ts#recordedPurchaseBasisCents` (78–107)
  de-duplicates only equipment ids of *currently owned* machines with basis, so
  both keys are summed. `postAssetDisposalGain` also writes `tax_basis:<assetId>`
  (1323) without clearing the machine-id key. Result: eligible spend, §179,
  bonus/MACRS deduction and `deferredIncomePosition` are computed on roughly
  twice the real basis after a sale.
- **Why High.** Economically exploitable deduction minting through a normal,
  repeatable tool sequence; corrupts persisted tax basis.
- **Exact fix.** Make basis follow the asset exactly once: in
  `sell_machine`'s handler (`machinery.ts:1460–1594`), after a successful sale
  remove `tax_basis:<machineId>` from `programsState.funds` (and transfer it to
  `tax_basis:<equipmentId>` exactly once via the posting id marker). In
  `tax.ts#recordPurchaseBasesFromLedger`, skip an `Equipment purchase` posting
  whose acquisition already has a live `tax_basis:` key under either the machine
  id or the catalog id, and never create a basis from a posting already marked
  `asset_sale_tax:`. Additionally make `recordedPurchaseBasisCents` sum by
  acquisition identity (one basis per asset id/alias pair) rather than raw key
  count.
- **Positive regression.** Buy a machine for 500,000c, sell it, run one Night
  and file: `recordedPurchaseBasisCents === 500_000`, exactly one `tax_basis:`
  key exists, and the disposal gain is reclassified once.
- **Negative regression.** Replay the same Night twice: no additional basis key,
  no second capital-gain posting, and `assertStateInvariants` passes.

## TAX-07 (High) — Structure purchases create no tax basis; structure capital treatment is dead

- **Evidence (source-verified).** `tax.ts#recordPurchaseBasesFromLedger` has a
  structure branch keyed on
  `STRUCTURE_PURCHASE_MEMO_PREFIX = 'Structure purchase '` (`tax.ts:536, 542–557`).
  A source-wide grep finds **no producer** of that memo: `structures.ts#build_structure`
  calls `buildFlowerCoolerStructure`, `buildGrainBinStructure` and
  `buildFixedStructure`, which post memos `Build flower cooler <id>`,
  `Build grain bin <id>` and `Build structure <id>`
  (`infrastructure-assets.ts:592–608, 798–813, 859–874`). Consequently structures
  never enter `recordedPurchaseBasisCents`, so `grain_bin`/`single_purpose_structure`
  MACRS classes (which `set_tax_election` advertises) never affect a deduction;
  and `sell_structure`'s `Structure sale <id>` posting finds no basis in
  `applyPendingAssetSaleGains`/`postAssetDisposalGain`, emits `BASIS_MISSING`
  and leaves the gain ordinary (`tax.ts:1359–1405, 1230–1347`). `lat.md/finance.md:67`
  claims the structure basis branch is live — documentation/source drift.
- **Why High.** Advertised capital-timing capability dead and materially
  misleading; parcel and structure disposals lack parity.
- **Exact fix.** In `buildFixedStructure`, `buildGrainBinStructure` and
  `buildFlowerCoolerStructure` (`infrastructure-assets.ts`), change the ledger
  memo to `Structure purchase <id>` (keeping the cost on the `structures` debit
  leg), or call `tax.ts#recordPurchaseBasis(next, id, costCents)` directly. Use
  the same `id` that `sell_structure` writes into `Structure sale <id>`. Update
  `lat.md/finance.md:67` to cite the real producer once fixed.
- **Positive regression.** `build_structure({structureKind:'grain_bin_hopper',
  capacityBu:1000})`; after one Night `recordedPurchaseBasisCents` increases by
  the build cost and `get_tax_forms` shows the larger expensing/depreciation.
  Selling that structure reclassifies its gain to `capital_gains` with a
  `CAPITAL_GAIN_RECORDED` notice.
- **Negative regression.** A duplicate structure id or insufficient cash posts
  no memo and no basis; a second Night does not double-count the basis.

## TAX-08 (High) — Filing is voluntary and unpenalized; extension is advertised as completion

- **Evidence (source-verified).** `file_tax_return` is a public M/A/E tool
  (`finance-tax.ts:158`) but nothing requires it. `tax.ts#postYearEndTaxExtension`
  (714–744) records only `tax_extension:<year>` at day 365 when income ≥ 500,000c
  and no return was filed — no assessment, no lock. `tax.ts#postUnderpaymentPenalty`
  (816–828) returns immediately when no `tax_filed:` marker exists;
  `tax-audit-night.ts#taxAuditNight` (36–42) likewise audits only when a return was
  filed. No `failure_to_file` code or posting exists anywhere in `src/farmbench`.
  Meanwhile `finance-filings.ts#get_tax_forms` publishes
  `yearEndComplete: filedThisYear || extensionThisYear` (189–192), so a mere
  extension memo is reported as year-end completion.
- **Why High.** Major compliance gap and economically exploitable: an agent can
  avoid all income tax, the audit and the underpayment penalty simply by never
  calling `file_tax_return`, while `get_tax_forms` tells it the year is complete.
- **Exact fix.** Add a once-per-year day-365 Night failure-to-file assessment in
  `tax.ts#postYearEndTaxExtension` (or a new `postFailureToFileNight` called from
  `lending-night.ts#settlementSweepsNight` near line 128): when
  `taxYearIncomeCents(state) >= TAX_FILING_THRESHOLD_CENTS` and no `tax_filed:`
  marker exists, post a balanced `taxes`/`cash` (or `taxes_payable` when cash is
  short, via `postUncoveredObligation`) charge of e.g. 25% of
  `estimatedTaxDue(..., 2000)` behind a `tax_failure_to_file:<year>` marker, and
  emit a notice naming `file_tax_return`. Change `get_tax_forms`'s
  `yearEndComplete` to `filedThisYear` only and expose `extensionThisYear`
  separately with an explicit "still must file" note. Register any new notice
  code/result code in `tool-codes.ts`.
- **Positive regression.** On a farm with 1,000,000c ledger income and no filing,
  the day-365 Night posts exactly one failure-to-file charge and a notice naming
  `file_tax_return`; `get_tax_forms.yearEndComplete === false`,
  `extensionThisYear === true`.
- **Negative regression.** Filing on day 300 with full prepayment means no
  failure-to-file charge at day 365 and no underpayment penalty; replaying the
  Night does not double-charge.

## TAX-09 (Medium) — Machine/structure disposal gain depends on Night timing

- **Evidence (source-verified).** `sell_machine` writes
  `Equipment sale <equipmentId ?? machineId>` (`machinery.ts:1574`), while the
  purchase basis lives under `tax_basis:<machineId>` (`equipment-acquisition.ts:60–74`).
  `applyPendingAssetSaleGains` looks up `tax_basis:<assetId>` from the sale memo
  (`tax.ts:1371–1373`), misses when the ids differ, writes a `BASIS_MISSING`
  marker `asset_sale_tax:<postingId>` and leaves the gain ordinary
  (`tax.ts:1374–1391`). The Night later re-creates a basis under the catalog id
  (see TAX-06) but the marker blocks reprocessing, so filing in the same phase
  as the sale permanently misclassifies the gain. `sell_structure` has the same
  id-shape issue plus the missing producer (TAX-07).
- **Why Medium.** Partial mechanic/hidden state: the gain is eventually
  reclassified on some paths but not all, with no signal to the agent that the
  order of operations changed the tax result.
- **Exact fix.** Post the sale memo with the canonical basis id (the machine id
  / structure id that owns `tax_basis:`), e.g. `Equipment sale <machineId>
  equipment=<equipmentId>`; keep `memoAssetId` parsing on the first token.
  Do not write the `asset_sale_tax:` once marker when the only problem is a
  missing basis key — defer the posting until basis exists, or post the gain
  against `bookValue` using the recorded basis transfer from TAX-06. Ensure
  `applyPendingAssetSaleGains` and `postAssetDisposalGain` use the same id.
- **Positive regression.** Sell a machine in the evening and file in the same
  evening: the gain is reclassified to `capital_gains` exactly once with a
  `CAPITAL_GAIN_RECORDED` notice.
- **Negative regression.** Selling an opening asset with no recorded basis
  leaves the gain ordinary, emits `BASIS_MISSING`, and does not post a
  capital-gains entry; replay does not duplicate the marker.

## TAX-11 (Low) — `get_tax_forms` what-if `assetClass` is internally inconsistent

- **Evidence (source-verified).** `finance-filings.ts#get_tax_forms` validates a
  caller `assetClass` into `validation.election` (110–125), publishes
  `election.assetClass`, `depreciationCents: election.depreciationCents` and
  `depreciationSchedule` from that what-if class (133–173), but sets
  `form = stateDerivedTaxPosition(state)` (126), which uses the *recorded* class.
  The same response can therefore show two different depreciation numbers and a
  `taxDueCents` that does not match its own what-if class.
- **Why Low.** Localized read-only drift; no state corruption, but materially
  confusing when the agent compares what-if classes before electing.
- **Exact fix.** Pass the what-if class through consistently:
  `stateDerivedTaxPosition(state, 2000, assetClass)` (add an optional class
  parameter threaded into `taxElectionState(state, assetClass)`), and label
  `form` as `basis:'what-if'` when `assetClass` is supplied; otherwise keep
  `form` state-derived and drop the what-if `depreciationCents`/schedule fields.
- **Positive regression.** `get_tax_forms({assetClass:'grain_bin'})` returns a
  `form.taxDueCents` that equals the value obtained after successfully electing
  `grain_bin` and re-reading `get_tax_status`.
- **Negative regression.** `get_tax_forms()` with no what-if class returns the
  same `form` as `get_tax_status` and does not mutate any state or marker.

---

## Resolved since prior audit

Re-verified against current source; these are **not** re-reported as open.

- **TAX-03 (resolved).** The prompt's note that `close_period`,
  `get_balance_sheet` and `get_cash_flow_statement` are registered with engine
  callers is confirmed: `finance-tax.ts:379–508` registers all three; the
  handlers call `ledger.ts#closePeriod` (609), `#trialBalanceCents` (531) and
  `financial-report.ts#buildBalanceSheetReport` (253) / `#buildCashFlowReport`
  (268) / `#buildFinancialReport` (76), all live. No orphan statement helper.
- **TAX-04 (resolved for land and equipment posting; new gap isolated as
  TAX-07/TAX-09).** `applyPendingLandSaleGains` and `applyPendingAssetSaleGains`
  have live callers in `financial-lifecycle.ts#advanceFinancialLifecycles`
  (394–396) and `finance-tax.ts#file_tax_return` (197–200); `postLandSaleGain`
  and `postAssetDisposalGain` post balanced `other_income`/`capital_gains`
  reclassifications behind once markers. Basis recording is live via
  `recordPurchaseBasis` (`equipment-acquisition.ts:60`, `leases.ts:921`) and
  `postTaxDepreciationNight` (`tax.ts:585`, caller `financial-lifecycle.ts:394`).
  The remaining structure-parity and id-mismatch gaps are TAX-07/TAX-09, not a
  regression of TAX-04's posting logic.
- **TAX-01 (part resolved).** `set_tax_election` is public and records one
  asset-class election per crop year through `applyTaxElection` — confirmed.
  The expense-versus-depreciate and asset-cost remainder is TAX-01 above.
- **Historical leads only.** `prompt_results/agent-readiness-v6/tax-aware-farmer/`
  did not exist before this run. ACC-H3/ACC-H4 in the accountant audit
  (`entity-readiness/contractors/accountant/`) were read as leads; ACC-H4 is
  independently confirmed here as TAX-05. ACC-H3 (the accountant writing a raw
  `tax_election:` marker) is out of this persona's scope but corroborates that
  the marker is authoritative and once-per-year.
