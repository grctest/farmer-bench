# Swine / pork farmer - agent-readiness audit (v6)

**Persona:** a hog farmer running a narrow swine enterprise (feed conversion, pork sale,
optional curing) through the public tool surface for a full 365-day season.

**Fixed evidence setup:** seed `42` · ruleset `realism_v1` (current ruleset, livestock detail
`individual`) · opening scenario `standard` (canonical standard diversified farm) · horizon
`365` days · no dispatcher probe and no live model provider (runtime behavior **not re-probed**).
Source tree: `/workspace/farmer-bench`; no source, test, catalog, config or `lat.md/` file was
modified by this audit.

**Evidence classes used:** `source-verified` (read in current source, file:line),
`committed-artifact` (checked-in artifact only), `runtime-probed` (none in this audit),
`historical` (prior report/lead only). Source arithmetic can prove an impossibility or a
valuation gap; it cannot prove that a dispatcher path succeeds at runtime.

## Overall verdict

**Partially functional.**

The basic swine husbandry loop is exposed and reachable: `buy_livestock` → optional
`create_housing`/`move_herd` → `manage_livestock action=feed|water|reserves|growth_curve` →
`get_herd_status` → `manage_livestock action=treat|breed|parturition|colostrum` →
`process_livestock` / `send_to_processing` / `manage_livestock action=sell|auction` →
`sell_product product=pork` → Night ledger/NAV settlement. The processor slot ledger,
movement-certificate gate, withdrawal gate, welfare floor and value-added curing line all
have live engine consumers.

It is not fully functional because three parts of the advertised swine model do not hold:

1. Farrowing can push a housed herd past its housing capacity; the Night invariant then throws
   a `TypeError` that the dispatcher classifies as `HARNESS_ERROR`, and no M/A/E tool can be
   called at Night to repair it (SW-01, Critical).
2. Newborn head inherits the adult herd average weight, so a 10-piglet litter can be
   processed or sold immediately at ~140 kg/head (SW-02, Critical).
3. The stage-scoped swine roles (nursery/finish/sow) and the raw-meat `collect` route are
   published but have no live caller (SW-03, SW-04, High).

## Technical result

- **Supported:** purchase, housing, feeding, watering, reserves, growth readouts, treatment
  with withdrawal, breeding with a seeded conception roll, gestation on the Night tick,
  parturition, colostrum, reportable-disease standstill (ASF/PRRS with a swine radius),
  routine procedures (castrate/tag_id are skill-gated), welfare report, processor delivery with
  a persisted slot ledger, live/auction sales through one sale gate, carcass delivery,
  pork-lot sale, curing line, and ledger/NAV settlement.
- **Not supported / defective:** raw-meat `collect product=pork unit=kg` (no writer ever seeds
  the per-product pork bucket), the swine production-role tree (no caller of
  `livestockRoleForHerd`), disposal-compounding run flag, housing-guide economics, and safe
  farrowing inside a capacity-limited barn.
- **Not re-probed:** no fixed-seed dispatcher probe was authorized, so no runtime success is
  claimed for any path.

## Economic result

Source-derived arithmetic (not a runtime result):

- A purchased hog costs `30,000` cents/head plus a 3-day starter reserve. It arrives at
  catalog age `180` d, i.e. above the swine curve's `120`-d market age and `140` kg cap, so it
  has **zero growth headroom**. Realizable value is ~`23,100` cents/head on the live sale
  (`165` c/kg × `140` kg), ~`23,150` on process+sale (`75` c/lb × 140 kg) and ~`17,130` on a
  grade-A carcass delivery (74% dressing). Buying finishers is structurally loss-making.
- The only profitable branch is breeding, and its result depends on SW-02: with the
  newborn-weight defect one farrowing of 10 piglets can realize ~`231,450` cents of pork from
  a `30,000`-cent sow herd; with a correct ~1.5 kg newborn weight the same litter realizes
  ~`2,475` cents, well under the sow herd's feed bill. **No evidence of persona profitability
  on correct mechanics.**

## Index

| Document | Contents |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | `get_herd_status`, `get_processor_queue`, `manage_markets action=weight`, care-due and slot notices |
| [stage-2-acquisition-housing.md](stage-2-acquisition-housing.md) | `buy_livestock`, `order_input`, `create_housing`, `move_herd`, caps and arrival standstill |
| [stage-3-feeding-growth.md](stage-3-feeding-growth.md) | `manage_livestock action=feed|water|reserves|growth_curve`, swine ration, growth curve, FCR |
| [stage-4-breeding-health.md](stage-4-breeding-health.md) | `breed`, `parturition`, `colostrum`, `treat`, `report_disease`, `standstill_status`, castrate/tag_id, `manage_herd_work` |
| [stage-5-welfare-housing-disposal.md](stage-5-welfare-housing-disposal.md) | `get_welfare_report`, housing/pasture, `manage_predation`, mortality and disposal |
| [stage-6-sale-processing.md](stage-6-sale-processing.md) | `sell`, `auction`, `send_to_processing`, `collect product=pork`, `process_livestock`, `sell_product pork`, curing line |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | ledger/cash settlement, NAV buckets, second cycle, rejection paths |
| [findings-and-fixes.md](findings-and-fixes.md) | 12 ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | what was verified, what was not, search queries, evidence summary |

## Finding counts

Critical 2 · High 2 · Medium 6 · Low 2 (including the carried-open F13-01).
