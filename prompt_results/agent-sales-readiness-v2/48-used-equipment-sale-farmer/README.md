# Used-equipment-sale farmer — agent sales readiness v2 (re-run)

Prompt: `prompts/sales-prompts/48-used-equipment-sale-farmer.md`
Lens: resale value scaled by condition, gain/loss posting and work-order binding, over a full 365-day season.
Audit date: 2026-12-18. Code state: working tree at `/workspace/farmer-bench` (no source edits made).

## Verdict

**PARTIAL — the sale is live, engine-quoted and NAV-real; the used-equipment value flow is not agent-ready as a trading edge and carries two high-severity settlement defects.**

The mechanic is not cosmetic: a fixed-seed dispatcher probe sells real opening-fleet machines, the engine quote (condition → hours/age → 25% used haircut) is the payable price, caller prices are ignored and echoed, the machinery NAV bucket drops by exactly the carried resale mark, and cash rises by the net proceeds. But the disposal **book basis** is full-condition value rather than anything NAV carries, which books an 8.38M¢ loss on a 39.75K¢ NAV move and drives the `equipment` ledger account negative; the sale also accepts **undelivered** machines; and several enabling-tool / binding hints are wrong. Finally, the buy→repair→sell loop is structurally loss-making, and no committed 365-day artifact exercises it.

## Evidence base

| Kind | Artifact | Notes |
| --- | --- | --- |
| Fixed-seed dispatcher probe | `probes/probe-sell-machine.seed1.ts` → `probes/probe-sell-machine.seed1.out` | `createRun({seed:'1'})`, `createSession`, two opening-fleet `sell_machine` calls (one with a forged `priceCents`), one `buy_machine` + immediate sale of the undelivered unit. No ticks, no tests. |
| Committed 365-day artifact | `docs/reference/scripted-year-baseline.json` | `driver: scripted_farm_year`, `days: 365`, seeds 1/2/3, all `profitable: false`; zero `sell_machine` calls in the artifact. |
| Static chains | file#symbol citations in every stage doc and in `findings-and-fixes.md` | Tests were **not** run (operator constraint); no test suite was executed. |

Probe headline numbers (seed `1`, opening state: NAV 22,511,000¢, machinery bucket 5,130,000¢, cash 10,000,000¢, equipment ledger 0¢):

- `combine_class7` (condition 60, 4,100 h): full-condition 9,166,667¢; condition-applied 5,500,000¢; engine sale quote 825,000¢; book value 9,166,667¢.
- Sale: gross 825,000¢, commission 24,750¢, transport 15,000¢, proceeds 785,250¢, posted loss 8,381,417¢; terminal NAV moved **−39,750¢** and the equipment account moved 0 → **−9,166,667¢**.
- A later undelivered `subsoiler` (available day 8) sold on day 1 for 639,750¢ with book value 0¢ and a 639,750¢ `other_income` gain while real cash fell 260,250¢.

## Document index

| File | Stage | Read it for |
| --- | --- | --- |
| `01-orientation.md` | Orientation | What the observation surfaces before a sale, and where condition/book/resale live. |
| `02-condition-scaling.md` | Condition scaling | `resaleValueAtCondition` / `fullConditionValueCents` callers and the measured linear ladder. |
| `03-book-value.md` | Book value | `resaleValueCents` as a live NAV field versus the disposal book basis. |
| `04-work-order-binding.md` | Work-order binding | `MACHINE_IN_USE`, `boundMachineIds`, resource-holding statuses, attachment gaps. |
| `05-sale-call.md` | Sale call | `sell_machine` exposure, reachability, quote authority, caller-price echo, gates. |
| `06-gain-loss-posting.md` | Gain/loss posting | The balanced posting, its book basis, and the phantom gain/loss cascade. |
| `07-nav-reflection.md` | NAV reflection | Exact NAV reconciliation, forced-liquidation basis, standing/receivables. |
| `08-settlement-and-evidence.md` | Settlement and evidence | 365-day evidence, structural profitability, what a fixed-seed season can and cannot show. |
| `findings-and-fixes.md` | All | Severity-ranked findings with exact file/symbol fixes. |

## Severity summary

| Id | Severity | Finding |
| --- | --- | --- |
| H1 | High | Opening-fleet disposal basis is full-condition value, not NAV/purchase basis → giant P&L loss, negative `equipment` account, later phantom gains. |
| H2 | High | `sell_machine` settles undelivered machines (ordered, lead time up to 42 days). |
| M1 | Medium | `MACHINE_IN_USE` checks only bound machines, not bound attachments/headers. |
| M2 | Medium | Lien refusal always names `release_lien`, even when `pay_off_lien` is the required next step. |
| M3 | Medium | `LEASED_MACHINE` names `terminate_lease`, a land-lease tool that cannot terminate a machine lease. |
| M4 | Medium | Buy→repair→sell is structurally loss-making; no committed 365-day evidence covers it. |
| L1 | Low | `get_machinery_status` quotes with an hours-proxy age while settlement uses calendar age. |
| L2 | Low | Auction observation estimate uses a different book basis than auction settlement. |
| L3 | Low | An open shop job is not guarded when its machine is sold (paid repair silently stranded). |
| L4 | Low | A `proposed` work order can keep a dangling machine reference after the machine is sold. |
| L5 | Low | Observation sale slice omits `condition`, the dominant quote driver. |
| L6 | Low | The engine `sellMachine` helper holds no gate; all safety lives in one handler caller. |
