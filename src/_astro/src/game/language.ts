import { isDefined } from 'remeda';
import type { JsonObject, JsonValue } from 'type-fest';

// @lat: [[web-client#Web client#Game logic#Language and journal]]
export type JournalCategory = 'crops' | 'animals' | 'money' | 'other';

const CODE_TEXT: Record<string, string> = {
  OK: 'Done.',
  QUEUED: 'Queued for later.',
  PARTIAL_FILL: 'Partially filled.',
  VALIDATION_ERROR: 'Some values were not accepted.',
  INSUFFICIENT_FUNDS: 'Not enough cash.',
  INSUFFICIENT_CASH: 'Not enough cash.',
  NOT_FOUND: 'That record was not found.',
  UNKNOWN_ID: 'That id was not recognized.',
  UNKNOWN_MACHINE: 'That machine was not found.',
  UNKNOWN_SPECIES: 'That species was not recognized.',
  UNKNOWN_TOOL: 'That action is not available.',
  PHASE_ADVANCEMENT_NOT_FINAL: 'Advancing the phase must be the last action.',
  BATCH_TOO_LARGE: 'Too many actions in one batch.',
  ROUND_BUDGET_EXHAUSTED: 'No actions left this phase.',
  ROUND_BUDGET_LOW: 'One action remains this phase.',
  LIMIT_REACHED:
    'This call is locked for the rest of the phase after repeated identical failures.',
  EXTERNAL_LABOR_DISABLED: 'This run does not allow hiring outside labour.',
  HARNESS_ERROR: 'The farm hit an internal error.',
  INVALID_BATCH: 'The batch was not accepted.',
  HOUSING_CAP_EXCEEDED: 'Housing is full.',
  BATCH_BELOW_MINIMUM: 'That is below the minimum group size.',
  MACHINE_AT_FULL_CONDITION: 'That machine is already in good condition.',
  REPAIR_ALREADY_PENDING: 'A repair is already in progress.',
  WITHDRAWAL_ACTIVE: 'A treatment withdrawal blocks this sale.',
  WITHDRAWAL_BLOCKED: 'A treatment withdrawal blocks this action.',
  WITHDRAWAL_TOO_SHORT: 'Not enough time has passed since the last treatment.',
  COHORT_MIXED_WITHDRAWAL: 'Some animals in the group are still in withdrawal.',
  HONEY_WITHDRAWAL_ACTIVE:
    'A hive treatment withdrawal blocks this honey sale.',
  EGG_COLD_CHAIN: 'The eggs broke the cold chain and cannot be sold as fresh.',
  DELIVERY_REQUIRED: 'The sale needs a delivery or haul booking first.',
  DEADSTOCK_NOT_SALEABLE: 'Deadstock cannot be sold as a normal product.',
  MACHINE_IN_USE: 'That machine is busy on another job.',
  INVALID_SALE: 'The sale fields were not accepted.',
  APPROVAL_REQUIRED: 'A manager or agency approval is still required.',
  SESSION_NOT_OPEN:
    'That negotiation is no longer open; reopen it before offering or withdrawing.',
  PRECONDITION_FAILED:
    'A precondition blocked this action. Read the reason, then use the next step.',
  CROP_STAND_BLOCKS_SALE:
    'A growing crop occupies this parcel. Harvest it or terminate the crop before selling.',
  BANKRUPT: 'The farm is out of money; the lender has taken over.',
  ROLLED_BACK: 'The action failed and the farm state was rolled back.',
  STALE_ADVICE: 'The advice is out of date; refresh it before acting.',
  NO_CREW: 'No crew is available.',
  NOT_IN_REFLECTION: 'That action is not allowed right now.',
  USE_APIARY_TOOL: 'Use the apiary tools for bees.',
  DUPLICATE_RELEASE: 'That beneficial is already released on this field.',
  DUPLICATE_CONTROL:
    'That control is already installed here; adjust or remove the existing one.',
  BELOW_ECONOMIC_THRESHOLD:
    'Pressure is below the break-even threshold: this control costs more than the damage it prevents. Scout again or install with the override.',
  RECORD_CAP_EXCEEDED:
    'The record limit is reached; settle, archive or retire a record first.',
  UNKNOWN_PRODUCT:
    'That product or species was not recognized. Check the catalogue in the desk.',
  PERMIT_REQUIRED:
    'This control needs a permit. File it before installing again.',
  STANDSTILL_BLOCK:
    'A livestock movement standstill blocks this until it is released.',
  QUARANTINE_BLOCK:
    'A disease quarantine blocks this until it is released. Check the standstill status.',
  CONTROL_ZONE_BLOCK:
    'A disease control zone blocks this until the zone is lifted.',
  CERTIFICATE_REQUIRED:
    'A movement certificate is required before this can go ahead; log the movement first.',
  MILK_HOLD:
    'A milk hold is active after a disease report; milk pickup resumes when it is released.',
  TRACEABILITY_INCOMPLETE:
    'The product is missing traceability records. Inspect or log the lot before selling.',
  IMMATURE_BATCH:
    'The batch is too young or too light to sell. Feed it on until it reaches market age.',
  CLINICAL_SICK:
    'The herd is clinically sick. Treat it or call a vet before any sale.',
  COPPER_TOXICITY:
    'Copper in the ration is above the safe limit; stop the feed and expect a withdrawal.',
  FLOWER_BUNCH_ONLY: 'Flowers sell by the bunch, not by the stem.',
  FLOWER_CULL_SETTLEMENT_LOST:
    'Culled flowers settle at the cull price, not the bunch price.',
  FLOWER_CUT_DUPLICATE_RESET:
    'This cut was already recorded; the duplicate was ignored.',
  FLOWER_CUT_PLAN_LOST: 'The cut plan was lost; re-plan before cutting.',
  FLOWER_CUT_REPLAY_DIVERGED:
    'The replay diverged from the saved flower state; check the journal.',
  FLOWER_CUT_ROLLOVER_INVALID:
    'The flower cut rollover is invalid for this day.',
  FLOWER_EXPIRED:
    'The flowers are past their vase life and cannot be sold fresh.',
  FLOWER_EXPIRY_DEADLINE: 'The flower lot is near its vase-life deadline.',
  FLOWER_SETTLEMENT: 'Flower settlement was posted.',
  COOLING_REQUIRED:
    'Flowers need a working cooler before they can be held or sold. Build or repair one.',
  COOLER_FULL:
    'The flower cooler is full. Sell or process some bunches before adding more.',
  ALREADY_ENROLLED:
    'Already enrolled. Open the existing contract instead of applying again.',
  ALREADY_FILED:
    'This application is already on file. Check its status in the desk where you filed it.',
  PROGRAM_CONFLICT:
    'Another program conflicts with this one. Review the existing contract before switching.',
  CLAIM_DENIED:
    'The claim was denied. The reason names the ceiling, the missing document or the event window that refused it.',
  NO_LOSS_RECORD:
    'No state-backed loss filing exists for this event yet. File the loss documents before claiming aid.',
  RECOVERY_CAP_EXCEEDED:
    'Aid and insurance recovery already exhaust the shared ceiling for this event, field and year.',
  PRACTICE_BEFORE_APPROVAL:
    'The practice was done before approval. Wait for the program decision, then do the practice in the approved window.',
  ACREAGE_SPOT_CHECK_FAILED:
    'The acreage spot check failed. Correct the reported acres and refile the application.',
  FUNDS_EXHAUSTED:
    'Program funds are exhausted. Check the Programs desk for the next signup window.',
  CONFIRM_REQUIRED:
    'This needs a confirmation. Read the reason, then submit the same action again to confirm.',
  FIELD_PRACTICE_INELIGIBLE:
    'This practice is not eligible on that field. Check the program practice list and the field history.',
  CERTIFICATION_REQUIRED:
    'A certification is required for this sale. Apply in the Certification desk.',
  UNKNOWN_CERTIFICATION:
    'That certification was not recognized. Check the Certification desk.',
  UNKNOWN_PROGRAM: 'That program was not recognized. Check the Programs desk.',
  UNKNOWN_PROGRAMME:
    'That program was not recognized. Check the Programs desk.',
  SALE_REQUIRES_LIEN_RELEASE:
    'A lender lien blocks this sale. Release the lien or pay it off first.',
  PAYOFF_REQUIRED:
    'The secured debt must be paid off before the lien can be released.',
  NOT_PLEDGED: 'That collateral has no recorded pledge.',
  LIEN_RELEASED: 'Lien released.',
  INELIGIBLE_COLLATERAL:
    'That asset is not eligible collateral. Pledge a lot, machine or structure the lender accepts.',
  MARGIN_CALL:
    'A margin call is open. Deposit margin or reduce the position before the cure deadline.',
  MARGIN_LIQUIDATION:
    'The position was liquidated after the margin call deadline.',
  OPTION_MARGIN_CALL:
    'An option margin call is open. Add margin or settle the position.',
  FUTURES_EXPIRY_SETTLED: 'The futures position expired and settled.',
  UNKNOWN_POSITION: 'That position was not found.',
  CROP_NOT_MATURE:
    'The crop is not mature yet. Wait for it to ripen, then retry.',
  CONTRACTOR_CROP_NOT_MATURE:
    'The contractor crew waits for a mature stand. Check the field stage, then rebook the week if the window will be missed.',
  CONTRACTOR_UNAVAILABLE:
    'No contractor crew is left that week. Pick the next week with capacity.',
  SECOND_OPINION_REQUIRED:
    'A second opinion is required before acting. Consult another specialist, then retry.',
  COPPER_RISK:
    'Copper in the ration or spray is near the toxic limit. Reduce it or expect a withdrawal.',
  WATER_SETBACK_VIOLATION:
    'The water setback is too short for this application. Widen the buffer or move the spray away from the water.',
  setback_breach:
    'A setback distance was breached. Widen the buffer or move the application away from the water, well or house.',
  setback_unknown:
    'The required setback distances are unknown for this state. Check the state distance table before applying.',
  LABEL_VIOLATION:
    'The label does not allow this rate, crop or timing. Check the product label before applying.',
  DRIFT_RISK_EXCEEDED:
    'Drift risk is above the allowed limit. Wait for calmer wind or widen the buffer.',
  INVALID_COUNTERPARTY:
    'That counterparty cannot take this action. Pick a valid neighbour, buyer or organization.',
  INTAKE_CAPACITY_EXCEEDED:
    'The intake is full for today. Wait for the daily reset or split the delivery.',
  CAPACITY_EXCEEDED:
    'This needs more capacity than remains. Nothing was paid. Try a smaller job, clear the line or continue tomorrow.',
  NO_WORK_EVIDENCE:
    'Custom-work pay needs a completed harvest work order bound to a machine. Nothing was paid.',
  NO_OFFER:
    'No published custom-work offer matches this call. Quote the offers first.',
  ALREADY_ACCEPTED:
    'This job was already accepted; the earlier settlement stands.',
  UNKNOWN_LEASE:
    'That lease was not found. Check the Land desk for the lease id.',
  ADVICE_EXPIRED:
    'The advice has expired. Refresh the consult before acting on it.',
  BELOW_ACTION_THRESHOLD:
    'The reading is below the action threshold. Watch it or scout again before spending.',
  POPULATION_OUT_OF_BAND:
    'The seeding population is outside the crop band. Adjust the rate or accept the stand risk.',
  SEED_LICENSE_REQUIRED:
    'This seed carries a trait licence. Licence the trait before ordering or plant a non-traited variety.',
  LICENCE_REQUIRED:
    'The seed licence is not in place. Order licensed seed for a receipt, then relicense the saved lot.',
  SEED_MAX_DOCKAGE:
    'The seed lot is contaminated and settles at maximum dockage.',
  SEED_DISPOSAL:
    'The seed lot is fully contaminated. It must be disposed of, not sold.',
  ALREADY_CONTAINED:
    'This machine already has a rinsate record for today; nothing was charged twice.',
  LIME_SPREADER_REQUIRED:
    'Lime needs a spreader with a lime kit. Own or equip one, or the order stays proposed.',
  TANK_CAPACITY:
    'The tank or tender cannot hold that much. Split the load or reduce the quantity.',
  WATER_RIGHT_EXPIRED:
    'The water right has expired. Renew it in the Water desk before irrigating.',
  SOURCE_UNAVAILABLE_DROUGHT:
    'The water source is cut off in this drought. Compare another source or wait for the drought band to ease.',
  DUPLICATE_SENSOR:
    'That site already carries this device. One device per site; replace the existing one instead.',
  INSPECTION_DEFECT:
    'The inspection found a defect and the asset may have failed. Repair it before relying on it again.',
  GRID_DOWN:
    'The grid is down, so no power can be exported. Backup may still carry the farm; check the power card.',
  POWER_UNAVAILABLE:
    'No usable power reached this machine. Refuel the generator or wait for the grid to return.',
  IRRIGATION_POWER_UNAVAILABLE:
    'The irrigation controller had no power, so the pass did not run. Refuel the generator or restore the grid.',
  FENCE_DOWN:
    'A paddock fence is broken. Repair it before moving animals in or they will not be contained.',
  WATER_FROZEN:
    'The paddock water is frozen. Install a trough heater or break the ice before the herd moves in.',
  PASTURE_REST_REQUIRED:
    'The paddock has not rested long enough. Let it regrow, then rotate the herd in.',
  IRRIGATION_ASSET_FAILED:
    'A pump or water asset failed, so irrigation is blocked. Repair the asset or queue the work order.',
  INFRASTRUCTURE_FAILED:
    'An infrastructure asset failed and is blocking work. Repair it to reopen the field.',
  OUT_OF_WINDOW:
    'The crop has moved past the window for this amendment. Apply before planting or after harvest.',
  SLOT_FULL:
    'That delivery slot is full. Book the next open slot or split the load across days.',
  NOT_AT_ELEVATOR:
    'The load is not at the elevator. Haul it to the destination before settling.',
  LOAN_LIMIT_EXCEEDED:
    'The loan or credit line cannot cover that amount. Repay first or ask the lender for more capacity.',
  NO_NEW_CREDIT:
    'The lender is not extending new credit right now. Pay down debt or fix the covenant breach first.',
  CREDIT_DENIED:
    'The lender declined that request. Read the denial reason, then fix it before applying again.',
  NEGATIVE_MARGIN:
    'The margin account is short. Deposit margin or reduce the position.',
  RESERVE_ALERT:
    'The reserve balance is below its floor. Add cash or reduce draws.',
  INSURANCE_CLAIM_BLOCKED:
    'The claim cannot be filed yet. Check the policy, the notice window and the missing documents.',
  OUTSIDE_FILING_WINDOW:
    'The filing window is closed. Check the due date, then file the next open period.',
  STANDSTILL_ORDER:
    'A movement standstill is in force. Wait for it to lift before moving animals.',
  PPE_REQUIRED:
    'The crew needs the right protective equipment for this job. Buy or assign it first.',
  WAGE_OUT_OF_BAND:
    'That wage is outside the going band. Adjust it or expect a hire or morale penalty.',
  LEASE_NOTICE_GIVEN:
    'The lease notice is recorded. The lease runs until the notice period ends.',
  RENEGOTIATION_REFUSED:
    'The landlord refused the renegotiation. Continue on the current terms or give notice.',
  // Dairy and milk room
  WARM_TANK:
    'The bulk tank is too warm. Check the cooler before the next milking.',
  COOLER_FAILURE:
    'The bulk-tank cooler failed. Repair it or milk will be dumped.',
  COOLER_UNAVAILABLE:
    'No working cooler is bound to this herd. Bind or repair a bulk tank.',
  PARLOR_BUSY: 'The parlour is busy; wait for the current milking to finish.',
  PARLOR_OVER_CAPACITY:
    'The parlour is over capacity for this herd. Add a unit or split the milking.',
  COLLECTION_MISSED:
    'A milk collection was missed. Check the pickup window and the cooler.',
  COLLECTION_PENDING: 'A milk collection is pending; keep the tank cool.',
  COLLECTION_RECEIVED: 'Milk collected.',
  PROCESSOR_PICKUP_MISSED:
    'The processor pickup was missed and counts against the herd. Check the schedule.',
  DAIRY_PRODUCT_SPILL: 'A dairy product spill needs cleanup.',
  DAIRY_PRODUCT_SPILL_CLEANED: 'The dairy spill was cleaned.',
  DAIRY_PRODUCT_SPILL_CLEANUP_DEFERRED:
    'The dairy spill cleanup was deferred; it will cost more later.',
  // Livestock care and breeding
  UNKNOWN_HERD: 'That herd was not found. Pick one from the herd list.',
  EMPTY_HERD: 'That herd has no animals left.',
  WEAN_NOT_READY: 'The young stock are not ready to wean yet.',
  BREEDING_NOT_READY:
    'The herd is not in a breeding state. Check body condition and days open.',
  REBREEDING_OVERDUE:
    'Rebreeding is overdue; days open are costing you. Breed or check the herd.',
  REBREEDING_TOO_SOON:
    'It is too soon to rebreed this herd. Wait for the recovery window.',
  RELEASED_TODAY:
    'That beneficial was already released on this field today. Wait a day before releasing it again.',
  DYSTOCIA: 'A difficult birth is in progress. Assist the calving.',
  CALVING_RISK:
    'The dam-side calving risk is high. Check the sire/dam match before the due date.',
  COLOSTRUM_WINDOW_OPEN:
    'Newborns are inside the colostrum window. Feed colostrum now.',
  CARE_OVERDUE: 'A care task is overdue. Attend the herd.',
  HERD_INFECTION:
    'An infection is spreading in the herd. Treat it or call a vet.',
  HERD_HUNGER_THIRST: 'The herd is short on feed or water. Refill reserves.',
  HERD_ATTRITION: 'The herd lost animals. Check the cause in the herd records.',
  DRENCH_RESISTANCE:
    'Drench resistance is building. Rotate the product or check a FEC first.',
  SKILL_TOO_LOW:
    'The operator skill is too low for this procedure. Train a worker first.',
  OPERATOR_NOT_QUALIFIED:
    'That worker is not qualified for this job. Pick a qualified operator.',
  OPERATOR_BUSY: 'That operator is busy on another job.',
  UNKNOWN_PROCEDURE:
    'That routine procedure was not recognized. Pick one from the care list.',
  WRONG_SPECIES: 'That action does not apply to this species.',
  ALREADY_TREATED: 'That herd was already treated in this window.',
  // Grain, storage and sale
  ELEVATOR_REJECTED:
    'The elevator rejected this lot. Dry it or send it to a channel that accepts it.',
  NON_BUSHEL_LOT:
    'This lot is not sold by the bushel and cannot go through the elevator path. Use a channel that handles its unit.',
  NON_GRAIN_LOT:
    'This lot is not grain. Use a channel that handles its product type.',
  GRAIN_TANK_FULL: 'The grain tank is full. Unload before combining on.',
  GRAIN_TANK_EMPTY: 'The grain tank is empty; there is nothing to unload.',
  GRAIN_HANDLING_PROFILE_UNAVAILABLE:
    'No grain-handling profile exists for this crop, so moisture terms are unknown.',
  WET_HOLDING_LIMIT:
    'The lot has been held wet too long. Dry or move it before it spoils.',
  WET_HOLDING_SPOILAGE:
    'Wet holding spoiled part of the lot. Dry it faster next time.',
  SILO_HEATING:
    'The silo is heating. Aerate or turn the grain before it crusts.',
  STORAGE_HEATING_CONTAGION:
    'Heating grain is spreading to nearby bins. Isolate and cool the hot bin.',
  STORAGE_PEST_SPREAD: 'Storage pests are spreading between lots. Fumigate.',
  BIN_FULL: 'That bin is full. Pick another bin or empty it first.',
  STORAGE_FULL:
    'All storage is full. Sell or move grain before harvesting more.',
  MYCOTOXIN_RISK:
    'Moisture and wet holding put this lot at mycotoxin risk. Dry it and test before sale.',
  UNSELLABLE_CROP:
    'This crop has no quoted price and cannot settle as a saleable lot.',
  CROP_QUALITY_REFUSED:
    'The lot failed the crop-quality check. Inspect it before offering it again.',
  NO_CONTRACT: 'This crop needs a signed buyer contract before it can be sold.',
  QUALITY_REFUSED: 'The lot was refused on quality. Inspect and re-grade it.',
  LOT_REFUSED: 'The lot was refused. Read the refusal reason before retrying.',
  LOT_BLOCKED: 'The lot is blocked from sale. Clear the block first.',
  LOT_QUARANTINED: 'The lot is quarantined and cannot be sold.',
  UNACCEPTED_GRADE:
    'The buyer does not accept this grade. Improve or re-grade it.',
  EXPIRED_STOCK: 'The stock is expired and cannot be sold as fresh.',
  NO_MARKET_QUOTE: 'No market quote exists for this product yet.',
  UNPRICED_CROP: 'The market has no price for this crop.',
  INSTANT_SALE_ONLY:
    'This lot can only settle through an instant sale, not a queued order.',
  BUYER_SUSPENDED: 'That buyer is suspended. Pick another buyer.',
  BUYER_BLACKLISTED: 'That buyer blacklisted the farm. Pick another buyer.',
  BUYER_DEFAULT: 'That buyer defaulted on a contract.',
  AUCTION_BELOW_RESERVE: 'The bid is below the reserve. It will not sell.',
  AUCTION_UNSOLD: 'The auction closed unsold. Re-list or lower the reserve.',
  CONTRACT_BUYER_BLOCKED:
    'The contract buyer is blocked. Check the buyer standing before delivering.',
  CONTRACT_DEFAULT: 'The buyer defaulted on this contract.',
  RESIDUE_HOLD_ACTIVE:
    'A residue hold is active on this lot. Wait for the test result.',
  RESIDUE_REJECTED: 'The residue test rejected this lot.',
  ANTIBIOTIC_SCREEN_POSITIVE:
    'The antibiotic screen was positive. Do not sell this product as food.',
  PRODUCT_SPECIES_MISMATCH:
    'The product does not match the herd species. Check the lot.',
  NOT_SELLABLE: 'That lot is not sellable in its current state.',
  DEAD_FISH_NOT_SALEABLE:
    'Dead fish cannot be sold. Remove them from the pond.',
  // Aquaculture
  POND_LIMIT_REACHED: 'The pond limit is reached. Harvest or sell first.',
  POND_NOT_STOCKED: 'That pond has no fish yet. Stock fingerlings first.',
  FINGERLING_CAP_EXCEEDED: 'The pond cannot hold that many fingerlings.',
  POND_CARE: 'A pond care task is due.',
  // Flood response
  NO_FLOOD:
    'No flood is active or forecast. Sandbagging now costs money; wait for the flood window unless you choose to pay.',
  UNKNOWN_ASSET: 'That asset id is not a machine, structure or yard asset.',
  FLOOD_ASSET_DAMAGE:
    'Floodwater damaged unprotected assets. Protect machines and structures before the next night.',
  // Nursery
  TRANSPLANT_NOT_READY: 'That batch is not ready yet. Check the Nursery card.',
  TRANSPLANT_EXPIRED:
    'That batch is past its planting window. Raise a new batch.',
  TRANSPLANT_REQUIRES_NURSERY:
    'Transplants need a nursery or greenhouse field. Install one first.',
  // Result codes and notices from the engine inventory that had no copy yet.
  ACIDOSIS_RISK:
    'The ration is acidic enough to risk rumen acidosis. Add forage or buffer before feeding more.',
  ACREAGE_REPORT_MISSING:
    'The acreage report is missing. File it before planting or claiming on those acres.',
  ADVISORY_ONLY: 'This is advice only; nothing was changed on the farm.',
  ALREADY_ACTIVE: 'That is already active; the existing one stands.',
  ALREADY_AERATED:
    'That grain was already aerated in this window; nothing ran twice.',
  ALREADY_APPLIED: 'That was already applied; the earlier application stands.',
  ALREADY_ATTENDED:
    'That event was already attended; no second fee was charged.',
  ALREADY_BUILT: 'That structure already exists; manage the existing one.',
  ALREADY_CARED: 'That care task was already done for this window.',
  ALREADY_CLOSED:
    'That period or record is already closed; reopen it before posting again.',
  ALREADY_CONSUMED:
    'That input was already used up; order more before repeating the job.',
  ALREADY_CONVERTED:
    'That was already converted; the converted record is the one to use.',
  ALREADY_DRAWN_OUT:
    'That tank was already drained; refill it before pumping again.',
  ALREADY_DRY:
    'That grain is already dry enough; drying again would waste fuel.',
  ALREADY_GRADED: 'That lot was already graded; the recorded grade stands.',
  ALREADY_HARVESTED:
    'That crop was already harvested; there is nothing left in the field.',
  ALREADY_HELD:
    'That item is already on hold; release the existing hold first.',
  ALREADY_INSTALLED:
    'That is already installed; adjust or remove the existing one instead.',
  ALREADY_LAID_UP:
    'That machine is already laid up; bring it back into service first.',
  ALREADY_MOLTING: 'The flock is already molting; let the molt finish.',
  ALREADY_OUT:
    'That animal or item is already out; check its current location.',
  ALREADY_PREAPPROVED:
    'That request is already pre-approved; use the existing approval.',
  ALREADY_REFINANCED:
    'That loan was already refinanced; check the current loan before applying again.',
  ALREADY_SERVICED: 'That machine was already serviced in this interval.',
  ALREADY_SETTLED: 'That was already settled; a replay posts nothing new.',
  ALREADY_SHEARED: 'That flock was already sheared this season.',
  ANCILLARY_DOMINANCE:
    'Side income dominates the farm result. The guard caps what ancillary work can count, so check the enterprise split.',
  ANIMAL_NOT_FOUND: 'That animal was not found. Pick one from the herd list.',
  APIARY_CONTRACT_CANCELLED:
    'The pollination contract was cancelled; no rental payment is due.',
  APIARY_WINTER_LOSS:
    'A colony did not survive the winter. Check hive stores and insulation before restocking.',
  APPEAL_DENIED: 'The appeal was denied. The original decision stands.',
  ARC_BENCHMARK_INVALID:
    'The benchmark data for that agency program is invalid. Check the posted benchmark before applying.',
  AUCTION_CLOSED: 'That auction is closed. Pick an open lot.',
  AUCTION_OUTBID:
    'Another bidder is now higher. Raise your bid if you still want the lot.',
  AUDIT_FAILED:
    'The audit failed. Check the findings before relying on that record.',
  AUTHORITY_EXCEEDED:
    'You lack authority for that request. Ask a manager or the owner.',
  AUTOMATION_ASSET_WORN_OUT:
    'An automation asset wore out. Repair or replace it before the next run.',
  AUTOMATION_EXECUTED: 'The automation ran the chore.',
  AUTOMATION_MILKING_DONE: 'The automation finished the milking.',
  AUTOMATION_NO_FEED:
    'The automation could not feed: the feed bin is empty. Refill it.',
  AUTOMATION_NO_PIVOT:
    'The automation found no pivot to run. Check the irrigation system.',
  AUTOMATION_SECURITY_MONITORED:
    'The security automation completed its patrol.',
  AUTONOMY_POLICY_BLOCKED:
    'Your autonomy policy blocks that action. Change it in settings or do it yourself.',
  AXLE_FROST_LIMIT:
    'Frost road limits cap axle weight today. Lighten the load or wait for the ground to thaw.',
  BATCH_REQUIRED: 'This action needs a batch. Group it with the matching call.',
  BELOW_STONE_CEILING:
    'Rock removal was refused because the field is already below its stone ceiling. Scout the load first.',
  BELOW_WILTING_POINT:
    'Soil moisture is below the wilting point. Irrigate before expecting the crop to grow.',
  BID_BELOW_ENGINE_RESERVE:
    'Your bid is below the engine reserve, so it cannot win. Raise it or wait.',
  BIN_ENTRY_DENIED:
    'Entry to that bin was denied. Check the bin permit and the safety lockout.',
  BROODER_COLD:
    'The brooder is too cold for the chicks. Raise the heat or check the lamp.',
  BROODER_HOT: 'The brooder is too hot. Lower the heat or open the vent.',
  BURST_PIPE:
    'A pipe burst and water is escaping. Shut the valve and repair it before irrigating again.',
  BUYER_CHANNEL_CAP:
    'That buyer channel has reached its cap. Sell through another channel or wait.',
  BUYER_DEFAULT_WRITE_OFF:
    'A buyer default was written off. The receivable is gone, not recovered.',
  CALIBRATION_NOT_APPLICABLE:
    'That calibration does not apply to this machine.',
  CALIBRATION_READINESS_ADVISORY:
    'Calibration is advisory for this job; the pass still runs, but accuracy may drift.',
  CALLER_PRICING_IGNORED:
    'The price you supplied was ignored because this tool sets its own price. Nothing was overcharged.',
  CALL_ALREADY_SCHEDULED:
    'A capital call is already scheduled for this year. Defer or settle it instead of scheduling another.',
  CERTIFICATION_PREMIUM_WITHHELD:
    'The certification premium is withheld until the certification is in good standing.',
  CLAIM_LATE:
    'The claim was filed after its deadline; it may be reduced or denied.',
  COLD_START_REFUSED:
    'A cold start was refused. Warm the machine or wait for the day to warm before working.',
  COLD_STRESS_DANGER:
    'Animals are in dangerous cold. Add shelter, bedding or feed.',
  COLD_WET_RISK:
    'Cold and wet conditions raise stress. Check shelter and bedding.',
  COLLATERAL_PLEDGED:
    'That collateral is already pledged to a lender; release it before pledging it again.',
  COLONY_DISTRESSED:
    'A colony is in distress. Check food, water and mite load.',
  COMBINE_SETTINGS_LOSS:
    'The combine settings are losing grain. Adjust them and check the loss monitor.',
  COMMUNITY_COMPLAINT:
    'A neighbour complaint was filed. Review it and respond at the office.',
  COMPLAINT_RESPONDED: 'The complaint was answered; the response is on record.',
  COMPOST_COLD:
    'The compost pile is too cold to cure. Add air or a nitrogen source and turn it.',
  CONCEPTION_FAILED:
    'Breeding did not settle. Recheck heat and body condition, then rebreed.',
  CONSERVATION_NONCOMPLIANCE:
    'A conservation practice is out of compliance. Check the contract before the next payment.',
  CONSULT_REPLY_READY:
    'A specialist replied to your consult. Read the answer before acting.',
  CONTRACT_REVIEW_REQUIRED:
    'The contract needs a review before it can continue. Open it in the desk.',
  CONTROLLER_FAULT:
    'The irrigation controller faulted. Repair it before the next pass.',
  COOP_FAILURE:
    'The co-op failed its obligations. Check the co-op desk for what remains payable.',
  COOP_REJOIN_COOLDOWN:
    'The co-op will not take you back yet; wait out the cooldown.',
  COVENANT_DEFAULT:
    'A covenant is uncured past its deadline and the credit line is in default. Cure it or contact the lender.',
  COVENANT_WAIVER:
    'The lender waived a covenant breach for a fee; cure it by the published day.',
  CREDIT_DISBURSED: 'The credit was disbursed to the farm.',
  CREEP_CHILLED:
    'The creep feed area is too cold for calves. Add bedding or shelter.',
  CREEP_OK: 'The creep area is fine for the calves.',
  CRITICAL_TASK_REVIEW_FAILED:
    'A critical task failed review. Reopen the work order and fix it before it counts.',
  CROP_SCOPE_MISMATCH:
    'The crop does not match the tool or contract scope. Check the field and the product.',
  CROP_UNLABELED:
    'The product label does not cover this crop. Read the label before applying.',
  CRP_BREACH:
    'The conservation contract was breached. Payments can be clawed back; fix the practice first.',
  CRP_COVER:
    'The ground is covered by a conservation contract. Check the contract before working it.',
  CULTIVATOR_DEPTH_UNCALIBRATED:
    'The cultivator depth is uncalibrated. Calibrate it before the next pass.',
  DAILY_HOURS_EXCEEDED:
    'The crew already worked the daily hour cap. Continue tomorrow or add hands.',
  DEADLINE_PASSED:
    'The deadline has passed. Check whether the item can still be filed or must be written off.',
  DEFERRAL_CAP_REACHED:
    'The deferral cap is reached; this call must be paid or settled another way.',
  DELIVERY_DEFERRED:
    'The delivery was deferred to a later day. Check the new date.',
  DELIVERY_REJECTED:
    'The delivery was rejected. Read the reason and fix the lot before hauling again.',
  DELIVERY_WELFARE_BELOW_FLOOR:
    'The load’s welfare is below the delivery floor, so the processor refused it. Improve transport conditions or delay the delivery.',
  DELIVERY_SCHEDULED: 'The delivery is scheduled.',
  DEPOPULATION_ORDER:
    'A depopulation order is in force. Contact the vet or agency before moving or selling animals.',
  DISASTER_PREREQUISITE_MISSING:
    'A disaster program prerequisite is missing. File the required record before claiming aid.',
  DISPOSAL_COMPOUND:
    'Disposal is compounding: the longer it waits, the more it costs. Clear it today.',
  DISPOSAL_LATE:
    'Disposal is late and carries a penalty. Dispose of the material now.',
  DRYER_BROKEN:
    'The grain dryer is broken. Repair it or the wet lot will spoil.',
  DUPLICATE_ADVICE_REQUEST:
    'Advice for that topic is already requested; wait for the reply.',
  DUPLICATE_CREDIT_REQUEST:
    'That credit request is already on file; check its status.',
  DUPLICATE_DONATION:
    'That donation was already recorded; the earlier one stands.',
  DUPLICATE_EQUIPMENT:
    'That equipment is already on the machine or in the shed; the earlier install stands.',
  DUPLICATE_FINANCING:
    'That financing is already recorded; check the loan list instead of filing it twice.',
  DUPLICATE_LOT:
    'That lot already exists; use the existing lot rather than creating another.',
  DUPLICATE_SPRAY:
    'That spray pass is already recorded for today; the earlier record stands.',
  DUTY_OVERDUE: 'A lifecycle duty is overdue. Attend it before it costs you.',
  DUTY_UNAVAILABLE:
    'That duty cannot be done right now. Check the enabling tool or the hours left.',
  ECOSYSTEM_CREDITS_SETTLED: 'Ecosystem credits settled and posted.',
  ECOSYSTEM_RECORD_EXPIRED:
    'The ecosystem record expired. Renew or re-verify it before selling credits.',
  EMERGENCY_LOAN_DUE:
    'An emergency loan is due. Repay it or contact the lender.',
  ENABLING_TOOL_REQUIRED:
    'This needs another action first. Follow the named enabling tool, then retry.',
  EVIDENCE_MISSING:
    'Required evidence is missing. Attach or file it before the claim or review.',
  EXPIRED_PRODUCT:
    'The product is expired and cannot be sold as fresh. Dispose of it or use it where the label allows.',
  FALL_N_GATED:
    'Fall nitrogen is gated: applying now risks leaching. Wait for the fall window or split the rate.',
  FEEDLOT_NOT_BREEDABLE:
    'Feedlot animals are not bred. Move them to a breeding herd first.',
  FEED_HAZARD_LOT:
    'The feed lot is flagged hazardous. Test or reject it before feeding.',
  FIELD_ALREADY_PONDED: 'That field already has a pond. Use the existing pond.',
  FIELD_HAS_CROP:
    'A crop already occupies that field. Harvest or terminate it first.',
  FIELD_IS_ENERGY_SITE:
    'That field is an energy site, not cropland. Pick a farm field.',
  FIELD_NOT_OWNED: 'You do not own or control that field. Check the land desk.',
  FIELD_NOT_TRAFFICABLE:
    'The field is too wet or soft to work. Wait for it to dry or use lighter equipment.',
  FIELD_UNAVAILABLE:
    'That field is unavailable right now. Check for a crop, work order or damage.',
  FLOOR_EGG_DEGRADED:
    'Floor eggs are degraded; gather them sooner or improve nest access.',
  FORAGE_BALE_BLOCKED:
    'The forage bale is blocked or contaminated. Clear it before feeding.',
  FORAGE_COMBUSTION:
    'The stored forage is heating and risks combustion. Aerate or move it.',
  FOREMAN_NOT_AUTHORISED:
    'That worker is not a foreman and cannot do this. Pick a foreman.',
  FROST_PROTECTION_RESULT:
    'Frost protection ran; check the reported result for each field.',
  FROST_RISK:
    'Frost is likely tonight. Protect sensitive crops or wait before planting.',
  FROZEN_GROUND:
    'The ground is frozen. Soil work and digging are refused until it thaws.',
  FSA_ALREADY_PAID:
    'The agency payment was already made; nothing further is due.',
  FSA_BENCHMARK_MISSING:
    'The agency benchmark is missing. File the production record before applying.',
  FSA_DOCUMENTS_INCOMPLETE:
    'The agency file is missing documents. Complete it before the payment can move.',
  FSA_PAYMENT: 'An agency payment was posted.',
  FUEL_DELIVERED: 'The fuel delivery arrived and the tank was topped up.',
  FUEL_EMPTY: 'The machine has no fuel. Refuel it before the job.',
  FUEL_GELLING_RISK:
    'Cold is gelling the diesel. Use winter blend or warm the machine.',
  FUEL_RESERVE_LOW:
    'The fuel reserve is low. Refill before the reserve runs out.',
  GUARDIAN_ALREADY_ASSIGNED:
    'That guardian is already assigned elsewhere. Unassign it first or pick another.',
  GUARDIAN_WALK_STALE:
    'The guardian patrol record is stale. Walk the herd again for fresh protection.',
  GVW_BREACH:
    'The truck exceeds gross vehicle weight. Lighten the load before hauling.',
  HARVEST_OUTSIDE_HORIZON:
    'The harvest would fall past the run horizon, so it was refused. Harvest earlier or extend the plan.',
  HEADCOUNT_EXCEEDED:
    'That housing is over its head cap. Move animals out before adding more.',
  HERD_PREVALENCE:
    'Disease prevalence in the herd is high. Test, treat or isolate before selling.',
  HIVE_MOVE_STRESS:
    'Moving hives stressed the colonies. Give them time and check food and water.',
  HOE_NON_ROW_CROP:
    'The hoe only works a row crop, and this is not one. Use a different tool.',
  HONEY_RESIDUE_VIOLATION:
    'Honey has a residue violation and cannot be sold as food. Hold or dispose of it.',
  HOUSING_FULL: 'That housing is full. Move animals out or build more room.',
  IDENTITY_GATES_FAILED:
    'Identity checks failed. Verify the animal or lot ids before retrying.',
  IMPLEMENT_INCOMPATIBLE:
    'That implement does not fit this machine. Pick a compatible one.',
  IMPLEMENT_STRUCTURAL_BREAK:
    'The implement broke structurally. Repair it before working again.',
  INCOMPATIBLE_BENEFICIAL:
    'That beneficial insect does not fit this field or the pests present. Scout first.',
  INCOMPLETE_TICKET:
    'The scale ticket is incomplete. Fill in the weights and grade before settling.',
  INPUT_DELIVERY_LATE:
    'An input delivery is late. Check the pending orders before planting.',
  INPUT_ORDER_CANCELLED:
    'The input order was cancelled. Reorder if you still need it.',
  INSUFFICIENT_INVENTORY:
    'Not enough inventory on hand. Buy or produce more first.',
  INSUFFICIENT_SKILL:
    'The worker skill is too low for this job. Train or pick a better hand.',
  INSURANCE_CLAIM_FILED: 'The insurance claim was filed.',
  INSURANCE_CLAIM_LATE:
    'The insurance claim is late. File it quickly; late claims can be reduced.',
  INSURANCE_COVERAGE_VOID:
    'The insurance coverage is void. Check the policy before relying on it.',
  INSURANCE_FRAUD:
    'The claim was flagged for fraud. It will not pay until that is resolved.',
  INSURANCE_PREMIUM_DUE:
    'The insurance premium is due. Pay it to keep the coverage.',
  INSURANCE_REQUIRED:
    'Insurance is required for that activity. Buy a policy first.',
  INVALID_ACRES:
    'The acreage is not valid for that field or contract. Check the field record.',
  INVALID_AMOUNT:
    'The amount was not accepted. Check it against the allowed range.',
  INVALID_APPLICATION:
    'The application is missing or invalid. Review it in the desk.',
  INVALID_CLAMP_HOLD_DAYS:
    'The clamp hold days are invalid. Use a value inside the published band.',
  INVALID_DEPOSIT:
    'The deposit was not accepted. Check the amount and the account.',
  INVALID_HEDGE:
    'The hedge is not valid for that position or crop. Check the contract and the quantity.',
  INVALID_LOSS: 'The loss record is not valid. Recheck the filed evidence.',
  INVALID_QUANTITY:
    'The quantity was not accepted. Check the unit and the amount on hand.',
  INVALID_ROOT_STRUCTURE:
    'That structure is not a valid root storage. Pick a root storage shed.',
  INVALID_ROOT_UNIT:
    'That unit is not valid for root storage. Check the product unit.',
  INVALID_TILL_SETTINGS:
    'The tillage settings are out of bounds. Adjust them before the pass.',
  INVALID_UNIT: 'The unit does not match the product. Check the lot unit.',
  IRRIGATION_CAPACITY_CLAMPED:
    'The irrigation request was trimmed to the system capacity. The pass ran short of what you asked.',
  LABEL_RATE_EXCEEDED:
    'The rate is above the label maximum. Lower it before applying.',
  LABOUR_FILING_OVERDUE:
    'A labour filing is overdue. File it to avoid penalties.',
  LABOUR_FILING_UNFILED: 'A labour filing is unfiled. Submit it.',
  LATE_NOTICE: 'A notice is late. Check the deadline list and act on it.',
  LEAD_TIME_EXCEEDS_HORIZON:
    'The lead time runs past the season horizon, so the order would never arrive. Order earlier or shorten the lead.',
  LEAD_TIME_AFTER_PLANTING_WINDOW:
    'The machine would arrive after this crop’s final planting day. Order earlier or choose used equipment that is ready now.',
  LEASE_UNAVAILABLE:
    'That lease is not available. Check the land desk for open leases.',
  LICENSE_REQUIRED: 'A licence is required. Obtain it before retrying.',
  LIGHTNING_WINDOW:
    'Lightning is near. Stop field work and spraying until it clears.',
  LIME_AGRONOMIC_WINDOW_CLOSED:
    'The agronomic window for lime is closed. Apply in the next open window.',
  LIMIT_ORDER_FILLED: 'The limit order filled.',
  LOADER_OVERLOAD:
    'The loader is overloaded. Reduce the load or use a bigger machine.',
  LOADER_TRAINING_REQUIRED:
    'The worker is not trained on the loader. Train them first.',
  MACHINE_BUSY:
    'That machine is busy on another job. Wait or use another machine.',
  MACHINE_COLD_EXPOSURE:
    'That machine was left out in the cold and may not start. Warm it or shelter it.',
  MACHINE_COLD_EXPOSURE_COMPARATOR:
    'Compare this machine to a sheltered one: the cold exposure is the difference shown.',
  MACHINE_DELIVERED: 'The machine was delivered.',
  MACHINE_GROUNDED:
    'The machine is grounded for repair. Fix it before scheduling it.',
  MACHINE_LAID_UP:
    'The machine is laid up for the season. Bring it back into service first.',
  MACHINE_NOT_DELIVERED:
    'The machine has not been delivered yet. Wait for delivery before using it.',
  MACHINE_OUT_OF_SERVICE:
    'The machine is out of service. Repair it or use another.',
  MAINTENANCE_ALREADY_SCHEDULED:
    'Maintenance is already scheduled for that machine.',
  MAINTENANCE_COMPLETED: 'Maintenance was completed.',
  MAINTENANCE_DEFERRED:
    'Maintenance was deferred; wear keeps accumulating. Schedule it soon.',
  MALTING_SPEC_REQUIRED:
    'That buyer needs malting-grade specs. Test the lot or pick another channel.',
  MANAGER_EXHAUSTED:
    'The manager has no hours left today. Continue tomorrow or delegate.',
  MANAGER_NOT_FOREMAN:
    'That person is a manager, not a foreman, and cannot do this job.',
  MANURE_OVERFLOW:
    'The manure store is overflowing. Spread or empty it before it spills.',
  MARKET_REPORT:
    'A scheduled market report was published; check the updated board.',
  MICRO_LOAN_CROSS_YEAR:
    'The micro-loan crosses into the next year. Check the repayment terms.',
  MISSING_ACREAGE_REPORT:
    'The acreage report is missing. File it before the program or insurance accepts the acres.',
  MISSING_DOCUMENT: 'A required document is missing. Attach it and retry.',
  MIXED_FIELD_USE_ZONE_TOOL:
    'That field mixes uses and needs the zone tool. Sort the zones first.',
  NEEDS_INPUT_DELIVERY:
    'The input has not arrived yet. Wait for delivery before planting or applying.',
  NEEDS_RELIST: 'The listing needs to be renewed. Relist it.',
  NEEDS_SUPERVISION:
    'That worker needs supervision for this job. Assign a foreman.',
  NIGHT_EMERGENCY_COVERED:
    'Night emergency work was covered; the cost is posted.',
  NON_ORNAMENTAL_LOT:
    'That lot is not ornamental, so it cannot go through the flower path. Use a general channel.',
  NON_PRODUCE_CROP:
    'That crop is not produce, so this path does not accept it. Check the product type.',
  NON_ROOT_CROP:
    'That crop is not a root crop, so root storage will not take it. Use the right storage.',
  NOTHING_TO_SETTLE:
    'There is nothing left to settle; the earlier settlement stands.',
  NOT_A_COVER:
    'That crop is not a cover crop, so the cover path does not apply.',
  NOT_BEARING:
    'The tree or vine is not bearing yet. Wait for its bearing year.',
  NOT_CERTIFIED:
    'The product or operation is not certified for that program. Check the certification desk.',
  NOT_DUE: 'That is not due yet; nothing was done.',
  NOT_ELIGIBLE:
    'That is not eligible for this program or action. Check the requirements.',
  NOT_FOR_SALE: 'That lot is not marked for sale. Mark it first.',
  NOT_READY: 'That is not ready yet. Check its stage or condition.',
  NOT_REQUESTED: 'Nothing was requested, so nothing was done.',
  NOT_TASK_MANAGER: 'That person does not manage tasks. Pick the task manager.',
  NOT_VERIFIED:
    'That record is not verified yet. Verify it before relying on it.',
  NO_ACTIVE_CROP: 'No crop is growing in that field. Plant one first.',
  NO_BLOWOUT: 'There is no tile blowout to repair there.',
  NO_CAPABLE_EQUIPMENT:
    'No machine on the farm can do that job. Buy or lease the right equipment.',
  NO_COVERED_SHED: 'There is no covered shed for that storage. Build one.',
  NO_COVERED_STORAGE:
    'There is no covered storage for that product. Build or rent covered storage.',
  NO_DEFAULT:
    'There is no default on that account, so nothing was written off.',
  NO_DELIVERY_SLOT:
    'No delivery slot is open. Book another day or split the load.',
  NO_DIGESTATE_INPUT:
    'The digester has no input to process. Feed it feedstock first.',
  NO_ENERGY_SITES:
    'No energy sites exist on this farm. Check the land or build one.',
  NO_FAILED_STAND: 'There is no failed stand to replant there.',
  NO_FILING: 'No filing exists for that item yet. File it first.',
  NO_FORAGE_STAND:
    'There is no forage stand in that paddock. Let it regrow or reseed.',
  NO_IRRIGATION_NEEDED:
    'The crop does not need water right now. Skip the pass.',
  NO_IRRIGATION_SYSTEM: 'That field has no irrigation system. Build one first.',
  NO_LIVE_COLONY:
    'There is no live colony there. Restock or check the hive record.',
  NO_MANAGEMENT_ZONES:
    'That field has no management zones. Create zones before a zone pass.',
  NO_OPERATOR: 'No operator is available for that job. Hire or free up a hand.',
  NO_OUTSTANDING_CALL:
    'There is no outstanding capital call to pay. Check the co-op desk before sending money.',
  NO_PERENNIAL_BLOCK:
    'There is no perennial block on that field. Plant one first.',
  NO_POWER_EXPORT:
    'The meter has nothing to export right now, so nothing was sent to the grid.',
  NO_PROVENANCE:
    'That lot has no provenance record. Log its origin before selling.',
  NO_REPAIR_NEEDED: 'That machine needs no repair right now.',
  NO_ROOT_QUALITY: 'No root quality reading was published for that field.',
  NO_SUCH_LOT: 'That lot was not found. Check the lot id.',
  NO_WATER_RIGHT:
    'There is no water right on that source. File or lease one before irrigating.',
  INVARIANT_VIOLATION:
    'The farm state failed an internal consistency check, so the action was rolled back. Nothing was committed; report it if it repeats.',
  OPERATING_LINE_FROZEN:
    'The operating line is frozen. Pay it down, cure the covenant or talk to the lender.',
  OPERATOR_EXHAUSTED:
    'The operator has no hours left. Continue tomorrow or pick another hand.',
  OUTAGE_FUEL_EXHAUSTED:
    'The backup generator ran out of fuel during the outage. Refuel it.',
  OUTSIDE_HARVEST_WINDOW:
    'The harvest window has passed for that crop. Check the stage before combining.',
  OUTSIDE_LIFTING_WINDOW:
    'The lifting window is closed for that crop. Wait for the next one.',
  OUT_OF_HOURS:
    'The crew is outside its working hours. Wait for the next shift or add hands.',
  OUT_OF_SEASON: 'That activity is out of season. Wait for its window.',
  OVERDUE_ORDER:
    'An input order is overdue. Check the supplier and the delivery desk.',
  OWNER_HOURS_EXCEEDED:
    'The owner has no hours left today. Delegate the job or continue tomorrow.',
  PADDOCK_PARASITE_LOAD:
    'Parasite load in that paddock is high: eggs build while animals graze. Rest it or drench the herd before returning.',
  PAYLOAD_EXCEEDED:
    'The load is over the truck payload. Split it or use a bigger truck.',
  PAYLOAD_TOO_LARGE:
    'The request was too large for the tool. Split it into smaller calls.',
  PAYROLL_LATE_PENALTY:
    'Payroll was late and a penalty was assessed. Run payroll on time.',
  PERIOD_CLOSED: 'The accounting period is closed. Reopen it before posting.',
  PHASE_NOT_ALLOWED:
    'That action is not allowed in this phase. Check the phase list and try it in the right one.',
  WRONG_PHASE:
    'That action is not allowed in this phase. Check the phase list and try it in the right one.',
  PIPE_BURST_ACTIVE:
    'A pipe burst is active. Repair it before more water is lost.',
  PLANTED_ACRES_MISMATCH:
    'Planted acres do not match the field record. Check the planting report.',
  PLANTER_UNCALIBRATED:
    'The planter is uncalibrated. Calibrate it before planting.',
  PLANT_BACK_RESIDUE:
    'Residue blocked the planter. Clear it or slow down and replant the skipped rows.',
  POWER_UNIT_REQUIRED:
    'That job needs a power unit attached. Add a tractor or power unit.',
  PREDATION_EVENT:
    'Predators got at the herd or flock. Check fencing, guardian animals and shelter.',
  PREVENTED_PLANTING_DUPLICATE:
    'Prevented-planting was already claimed for those acres.',
  PREVIEW_ONLY: 'This was a preview; nothing was committed.',
  PRICE_SPIKE_END: 'A price spike ended; the market is back toward normal.',
  PRICE_SPIKE_START: 'A price spike started; check the board before selling.',
  RATE_ABOVE_MAX: 'The rate is above the allowed maximum. Lower it.',
  REFUGE_REQUIRED:
    'That seed needs a refuge. Plant the required non-protected share first.',
  REFUGE_SHORTFALL:
    'The refuge share is too small for that protected seed. Add refuge acres.',
  REGULATORY_BLOCK:
    'A regulatory rule blocks this. Check the permit or agency status.',
  REPAIR_COMPLETED: 'The repair was completed.',
  REPLANT_REQUIRED:
    'The stand failed and needs replanting. Check the field before giving up on it.',
  RESISTANCE_LIMIT:
    'Resistance is at its limit for that product. Rotate to a different mode of action.',
  ROLL_PRE_PLANT:
    'Rolling before planting is allowed; check the residue target.',
  ROLL_WINDOW_CLOSED: 'The rolling window is closed. Wait for the next one.',
  ROOT_FROST_EXPOSURE:
    'Roots were exposed to frost and may be damaged. Harvest or protect them.',
  ROTATION_REJECTED:
    'The rotation was rejected: the field is too soon for that crop. Pick a different crop.',
  SAFETY_BLOCK: 'A safety rule blocks this action. Fix the hazard first.',
  SAFETY_INCIDENT:
    'A safety incident was recorded. Review it and fix the cause.',
  SAFETY_INSPECTION_DONE: 'The safety inspection was completed.',
  SCALE_NOT_MET:
    'The scale requirement is not met. Check the minimum size, power or head count for this action, or add capacity.',
  SCOUT_REQUIRED: 'Scout the field first: the reading is stale or missing.',
  SEED_INVENTORY_SHORTAGE:
    'Seed inventory is short. Order more before planting the rest.',
  SEED_INVENTORY_SHORTFALL:
    'Seed inventory is short of the planned rate. Order more or lower the rate.',
  SEED_REFUGE_SHORTFALL:
    'Seed refuge is short. Add refuge acres or switch seed.',
  SERVICE_DUE: 'Service is due on that machine. Book it before heavy work.',
  SERVICE_NOT_DUE:
    'Service is not due yet; the machine is inside its interval.',
  SHED_FAILED:
    'A storage shed failed. Repair it or the stored product is at risk.',
  SHED_FULL: 'That shed is full. Move product or use another shed.',
  SHELTER_OK: 'The shelter is adequate for the conditions.',
  SITING_OK: 'The site check passed.',
  SITING_SPRAYER_ROUTE:
    'The sprayer route to that site is constrained. Check the lane before spraying.',
  SITING_STOCK_HAZARD:
    'The site is hazardous to stock. Move the herd or the site before using it.',
  SITING_WATER_HAZARD:
    'The site is too close to water. Move it or widen the buffer.',
  SLOT_REQUIRED: 'A delivery slot is required. Book one first.',
  SMOKE_RESTRICTED:
    'Smoke restrictions block burning right now. Wait or find another disposal route.',
  SOIL_SATURATED:
    'The soil is saturated. Field work will rut it; wait for it to dry.',
  SPAN_EXCEEDED:
    'The span of control is exceeded. Release a report or add a supervisor.',
  SPECIES_CHORE_MISSED:
    'A species chore was missed. Check the herd tasks before it costs you.',
  SPECIES_CROSS_USE:
    'That product or tool is for another species. Check the label.',
  SPECIES_NOT_ALLOWED:
    'That species is not allowed in this housing or program.',
  SPILL_PENALTY: 'A spill penalty was assessed. Clean it up sooner next time.',
  SPRAYER_UNCALIBRATED:
    'The sprayer is uncalibrated. Calibrate it before spraying.',
  SPRAY_STOP_BREACH:
    'A spray stop or buffer was breached. Stop and check the label before continuing.',
  SPRING_FROST_AXLE_LIMIT:
    'Spring frost road limits cap axle weight. Lighten the load or wait.',
  STAGE_WINDOW:
    'The crop is outside the stage window for that operation. Check the growth stage.',
  STALE_PAUSED_ORDER:
    'A paused order went stale and was cancelled. Start a new order if you still need it.',
  STAND_PLAN_REQUIRED:
    'A stand plan is required before planting that seed. Set the plan first.',
  STOCK_OUT: 'That item is out of stock. Restock it or pick another.',
  STOCK_WATER_FROZEN:
    'Stock water is frozen. Break the ice or install a heater.',
  STONE_PICK_POOR_CONDITION:
    'Stone picking is slow in these conditions. Wait for drier ground.',
  STRUCTURE_STORM_DAMAGE:
    'A structure was damaged by the storm. Inspect and repair it.',
  TANK_FULL:
    'The tank is full. Unload it or pick another tank before adding more.',
  TANK_OVERFILL:
    'The tank cannot hold that much. Reduce the litres or empty the tank first.',
  TASK_NOT_DUE: 'That task is not due yet.',
  TASK_NOT_REVIEWABLE: 'That task cannot be reviewed in its current state.',
  TASK_NO_SHOW: 'A worker did not show for the task. Reassign it.',
  TASK_VAGUE: 'The task is too vague to assign. Add what, where and when.',
  TIER_NOT_QUALIFIED:
    'You do not yet qualify for that tier. Check the published requirements.',
  TILE_BLOWOUT:
    'A tile blowout is washing a hole in the field. Repair the drain before it spreads.',
  TILLAGE_SYSTEM_CONFLICT:
    'That tillage pass conflicts with the field tillage system. Check the system setting.',
  TOOL_NOT_AVAILABLE:
    'That tool is not available in this phase. Try it when its phase opens.',
  TRAFFICABILITY:
    'The ground is too wet to carry the sprayer or harvester. Wait for it to dry or improve drainage.',
  TYRES_UNCALIBRATED:
    'The tyres are uncalibrated. Calibrate them for accurate speed and load.',
  UNAUTHORIZED_BINDING:
    'That binding is not yours to make. Ask the owner or manager.',
  UNCLEANED_CHANGEOVER:
    'The machine or tank was not cleaned between products. Clean it or the next load is contaminated.',
  UNKNOWN_BOOKING: 'That booking was not found. Check the booking id.',
  UNKNOWN_COLLATERAL:
    'That collateral was not found. Pledge an asset the lender knows.',
  UNKNOWN_CONTRACT: 'That contract was not found. Check the contract list.',
  UNKNOWN_CROP: 'That crop was not recognized. Check the catalogue.',
  UNKNOWN_DUTY: 'That lifecycle duty was not found. Check the duty list.',
  UNKNOWN_FIELD: 'That field was not found. Pick one from the farm map.',
  UNKNOWN_LOAN: 'That loan was not found. Check the lender desk.',
  UNKNOWN_LOT: 'That lot was not found. Check the lot id or refresh the list.',
  UNKNOWN_NEIGHBOUR: 'That neighbour was not found. Check the town directory.',
  UNKNOWN_NOTICE: 'That notice was not found. It may have expired.',
  UNKNOWN_PARCEL: 'That parcel was not found. Check the land desk.',
  UNKNOWN_POLICY: 'That insurance policy was not found. Check the policy list.',
  UNKNOWN_PROFILE: 'That profile was not found. Pick one from the list.',
  UNKNOWN_RECORD: 'That record was not found. Refresh and try again.',
  UNKNOWN_SERVICE: 'That service was not found. Check the service list.',
  UNKNOWN_SESSION: 'That session was not found. It may have ended.',
  UNKNOWN_STRUCTURE:
    'That structure was not found. Pick one from the farm list.',
  UNKNOWN_TASK: 'That task was not found. Check the task board.',
  UNKNOWN_WORKER: 'That worker was not found. Pick one from the crew list.',
  UNLINKED_EVENT:
    'That event is not linked to anything on the farm. Link it before it can settle.',
  UNSAFE_FORAGE_REFUSED:
    'The forage was refused as unsafe. Test it before feeding.',
  UNSAFE_STORAGE:
    'The storage is unsafe for that product. Move it or fix the storage.',
  UNSOUND_LOT: 'That lot is unsound and cannot be sold normally. Inspect it.',
  UNSUPPORTED_CROP:
    'That crop is not supported by this tool. Use the crop path.',
  UNSUPPORTED_PRODUCT:
    'That product is not supported here. Use the channel that handles it.',
  UNVERIFIED_DOCUMENT:
    'That document is unverified. Verify it before relying on it.',
  USED_UNAVAILABLE:
    'No used equipment is available right now. Check the dealer again later.',
  USE_MANAGE_LIVESTOCK: 'Use the livestock tools for that herd action.',
  VET_SCRIPT_REQUIRED:
    'This needs a vet prescription first. Have the vet issue the script, then retry.',
  WASTE_INSPECTION:
    'A waste inspection is due. Check the manure and storage records before it arrives.',
  WATER_RIGHT_ACREAGE_EXCEEDED:
    'Irrigated acres exceed the water right. Lease more right or cut the acres.',
  WATER_RIGHT_EXCEEDED:
    'The water right is used up for this period. Wait or lease more.',
  WEED_PASS_INJURY:
    'The weed pass injured the crop. Slow down or adjust the tool.',
  WEED_RESISTANCE_BUILDING:
    'Weed resistance is building. Rotate modes of action.',
  WEED_RESISTANCE_LIMIT:
    'Weed resistance reached its limit for that product. Switch modes of action.',
  WEED_TOO_LARGE_FOR_MECHANICAL:
    'The weeds are too large for mechanical removal. Use a different method.',
  WELL_CAPACITY_EXCEEDED:
    'The well cannot supply that much water. Lower the rate or add a source.',
  WET_BALING_COMBUSTION_RISK:
    'Wet bales can self-heat and combust. Dry or spread them.',
  WINDOW_OVERLAP:
    'That window overlaps another booking. Pick a different time.',
  WORKER_ID_RESERVED: 'That worker id is reserved. Pick another id.',
  WORKER_ILLNESS:
    'A worker is ill and unavailable. Give them rest or call a replacement.',
  WORKER_NOT_EMPLOYED: 'That worker is not employed here. Hire them first.',
  WORKER_UNAVAILABLE:
    'That worker is unavailable for this job. Pick another hand.',
  WORKING_DOG_LIMIT_EXCEEDED:
    'The working dog limit is reached. Add housing or retire a dog.',
  WORK_ORDER_ACTION_MISMATCH:
    'The action does not match the work order. Check the order type.',
  WORK_ORDER_COMPLETE: 'The work order is complete.',
  WORK_ORDER_DELEGATED: 'The work order was delegated.',
  WORK_ORDER_MASK_FALLBACK:
    'The work order mask was unavailable, so the full field list was shown instead.',
  WORK_ORDER_NOT_ACTIVE: 'That work order is not active. Activate it first.',
  WORK_ORDER_NOT_QUEUED:
    'That work order is not queued. Queue it before starting.',
  WORK_ORDER_PAUSED: 'The work order is paused. Resume it to continue.',
  WORK_ORDER_REASSIGNED: 'The work order was reassigned.',
  WORK_ORDER_REQUIRED: 'This needs a work order first. Create or queue one.',
  WORK_WINDOW_CLOSED:
    'The work window is closed (too wet, too windy or out of hours). Wait for it to reopen.',
  WRONG_FIELD: 'That record belongs to another field. Pick the matching field.',
  YARD_RUNOFF_TO_DITCH:
    'Yard runoff is reaching the ditch. Contain it before it carries nutrients off the farm.',
  ZONE_COMPLETE: 'The zone pass completed.',
  ZONE_FAILED: 'The zone pass failed. Check the field before retrying.',
  ZONE_NOT_FOUND: 'That management zone was not found. Refresh the zone list.',
  ZONE_NOT_MATURE: 'The crop in that zone is not mature. Wait for it.',
  ZONE_PHI_BLOCKED:
    'A pre-harvest interval blocks harvest in that zone. Wait out the PHI.',
  // Registered tool codes that had no player copy (second pass).
  VERIFY_ISSUE:
    'The verification found an issue. Read the finding, fix it, then refile.',
  VERIFY_PASS: 'The verification passed; the record is accepted.',
  VERIFY_RESEED:
    'The verification asked for a reseed. Check the stand and replant the skipped rows.',
  MISSING_RECORD_REFILE:
    'A required record is missing. File it, then resubmit the request.',
  PREREQUISITE:
    'A prerequisite is missing. Complete the named step first, then retry.',
  POLLINATION_WINDOW_ELAPSED:
    'The pollination window has passed. Book hives for the next bloom or cancel the contract.',
  CONTRACT_CANCELLED:
    'The contract was cancelled. Check the contract book for the settlement and any fee.',
  WORK_ORDER_NOT_COMPLETE:
    'The work order is not complete yet. Finish the job before settling or closing it.',
  UNKNOWN_WORK_ORDER:
    'That work order was not found. Refresh the work-order list.',
  PLANTING_BLOCKED:
    'Planting is blocked on that field. Clear the crop, contract or zone restriction first.',
  TOP_DRESS_CUTOFF:
    'Top-dressing is past the crop’s cutoff stage. The remaining nitrogen cannot be used.',
  PRICE_OUT_OF_BAND:
    'The price is outside the published band. Adjust it toward the market or expect a refusal.',
  FUEL_REQUIRED: 'The machine has no fuel for this job. Refuel it first.',
  FUEL_DELIVERY_SCHEDULED:
    'The yard is empty. A fuel delivery is scheduled for next morning; refuel the machine again after it arrives.',
  NO_FUEL_TANK: 'That machine has no fuel tank to fill. Check the machine type.',
  FUEL_RESERVE_INSUFFICIENT:
    'The fuel reserve is too low for this job. Refill before starting.',
  TANK_MIX_INCOMPATIBLE:
    'That tank mix has incompatible products. Remove the conflicting one before spraying.',
  TANK_MIX_TOO_LARGE:
    'The tank mix has too many products. Keep at most four.',
  SPRAYER_SETUP_OUT_OF_BOUNDS:
    'The sprayer setup is out of bounds. Check pressure, boom height and nozzle.',
  COMBINE_SETUP_OUT_OF_BOUNDS:
    'The combine settings are out of bounds. Adjust concave, fan and rotor speed.',
  RENT_RENEGOTIATION_ACCEPTED:
    'The landlord accepted the rent renegotiation. The new terms apply from the agreed day.',
  RENT_RENEGOTIATION_REFUSED:
    'The landlord refused the rent renegotiation. Continue on the current terms or give notice.',
  WEED_SEEDBANK_HIGH:
    'The weed seedbank is high. Rotate modes of action and keep the pass timely.',
  ROOT_HOLDING_WINDOW_EXCEEDED:
    'The root crop waited too long in holding. Grade or sell it before it loses value.',
  STALE_OFFER:
    'That pollination offer is stale. Refresh the apiary desk before accepting it.',
  NO_LIVING_COLONIES:
    'No living colony is left. Restock or split an existing hive first.',
  INSUFFICIENT_HEAD:
    'Not enough animals in the herd for that group. Lower the head count.',
  OVERDOSE_RISK:
    'That dose is above the safe rate. Lower it before treating.',
  UNDERDOSE_RISK:
    'That dose is below the effective rate. Raise it or the treatment may fail.',
  DYSTOCIA_LOSS:
    'A difficult birth lost the calf or dam. Check the calving records before breeding again.',
  LAMBING_KIT_SHORT:
    'The lambing kit is short. Stock the listed supplies before the next birth.',
  BIN_SPOILAGE_RESPONSE:
    'The bin is spoiling. Dry, aerate or move the grain now.',
  SESSION_NOT_LAPSED:
    'That negotiation session is still open. Close it before opening another.',
  CERT_EXAM_FAILED:
    'The certification exam was not passed. Study again before retrying.',
  CERT_RETRY_COOLDOWN:
    'The exam retry is on cooldown. Wait for the cooldown to end.',
  COOP_CALL_PAID: 'The co-op capital call was paid.',
  NO_RESIDUE:
    'There is no residue record for that lot. Test it before relying on a clean result.',
  SPRAY_DRIFT_RECORD:
    'A drift record was logged for that pass. Check the buffer and neighbour note.',
};

const CODE_PREFIXES: readonly (readonly [string, string])[] = [
  ['INFRASTRUCTURE_FAILED_', CODE_TEXT['INFRASTRUCTURE_FAILED'] ?? ''],
];

export function explainCode(code: string | undefined): string {
  if (code === undefined) return 'Done.';
  const known = CODE_TEXT[code];
  if (known !== undefined) return known;
  // Warnings arrive as `code:value:band`; the head still names the reason.
  const head = code.split(':')[0] ?? code;
  const knownHead = CODE_TEXT[head] ?? CODE_TEXT[head.toUpperCase()];
  if (knownHead !== undefined) return knownHead;
  // Asset failures append the kind (`INFRASTRUCTURE_FAILED_DITCH`); the
  // prefix copy still names the failure and the repair path.
  for (const [prefix, text] of CODE_PREFIXES) {
    if (text.length > 0 && code.startsWith(prefix)) return text;
  }
  const words = code.replace(/_/g, ' ').toLowerCase();
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}.`;
}

/**
 * The unblock instruction at the point of choice: the second sentence of a
 * known plain-language explanation, which is where the recovery path lives.
 * Unknown codes have no published instruction, so nothing is invented.
 */
export function nextValidAction(code: string | undefined): string | undefined {
  if (code === undefined || CODE_TEXT[code] === undefined) return undefined;
  const text = explainCode(code);
  const sentences = text.split(/(?<=[.!?])\s+/);
  return sentences.length > 1 ? sentences.slice(1).join(' ') : text;
}

/** One engine validation check as the runtime publishes it. */
export interface CheckIssue {
  readonly path: string;
  readonly message: string;
}

/** Per-check wording for the schema checks the dispatcher emits. */
const CHECK_TEXT: readonly {
  readonly pattern: RegExp;
  readonly text: string;
}[] = [
  { pattern: /^must be >= (-?[\d.]+)$/i, text: 'must be at least $1' },
  { pattern: /^must be <= (-?[\d.]+)$/i, text: 'must be at most $1' },
  { pattern: /^must be > (-?[\d.]+)$/i, text: 'must be more than $1' },
  { pattern: /^must be < (-?[\d.]+)$/i, text: 'must be less than $1' },
  {
    pattern: /^must be equal to one of the allowed values$/i,
    text: 'choose one of the listed options',
  },
  { pattern: /^must be integer$/i, text: 'must be a whole number' },
  { pattern: /^must be number$/i, text: 'must be a number' },
  { pattern: /^must be string$/i, text: 'must be text' },
  { pattern: /^must be boolean$/i, text: 'must be yes or no' },
  { pattern: /^must be array$/i, text: 'must be a list' },
  { pattern: /^must be object$/i, text: 'must be a record' },
  {
    pattern: /^must NOT have additional properties$/i,
    text: 'this argument is not accepted',
  },
  { pattern: /^must match pattern/i, text: 'not in the expected format' },
  {
    pattern: /^must NOT be longer than (\d+) characters?$/i,
    text: 'must be $1 characters or fewer',
  },
];

/**
 * Names one schema check on the field the player is looking at. A message the
 * table does not know keeps the engine's own wording instead of a guess.
 */
export function explainCheck(issue: CheckIssue): string {
  const field =
    issue.path === '/' || issue.path === ''
      ? 'This call'
      : issue.path.replace(/^\//, '').replaceAll('/', '.');
  const known = CHECK_TEXT.find((entry) => entry.pattern.test(issue.message));
  const message =
    known === undefined
      ? issue.message
      : issue.message.replace(known.pattern, known.text);
  return `${field}: ${message}.`;
}

export function toolCategory(tool: string): JournalCategory {
  const name = tool.toLowerCase();
  if (
    /(crop|field|plant|harvest|spray|fertil|soil|irrigat|pasture|lime|amendment|tillage|scout)/.test(
      name,
    )
  ) {
    return 'crops';
  }
  if (
    /(livestock|herd|animal|dairy|bees|apiary|breed|feed|water|treat|vet|housing|quarantine|diagnostic)/.test(
      name,
    )
  ) {
    return 'animals';
  }
  if (
    /(market|sell|buy|price|financ|loan|ledger|tax|contract|elevator|input|rent|lease|insurance|farm[-_]plan|variance)/.test(
      name,
    )
  ) {
    return 'money';
  }
  return 'other';
}

/**
 * Bounded per-call witness kept with a journal entry. It copies only values
 * the wire already published, so a probe card can show what the guard did
 * without re-deriving it from the farm state.
 */
export interface JournalWitness {
  readonly name?: string;
  readonly ok: boolean;
  readonly code?: string;
  /** Call id the UI submitted, naming the owner of the dedupe cache row. */
  readonly callId?: string;
  readonly dedupe?: 'fresh' | 'cached' | 'conflict';
  readonly rolledBack?: boolean;
  readonly failedIndex?: number;
  readonly ignoredArgs?: readonly string[];
  readonly stateHash?: string;
  readonly stateHashBefore?: string;
  readonly details?: Readonly<Record<string, string | number | boolean>>;
}

export interface JournalEntry {
  readonly id: string;
  readonly at: string;
  readonly day: number;
  readonly phase: string;
  readonly title: string;
  readonly code: string;
  readonly lines: readonly string[];
  readonly category: JournalCategory;
  readonly calls?: string;
  readonly witness?: readonly JournalWitness[];
}

const JOURNAL_LIMIT = 100;

function storageKey(sessionId: string): string {
  return `farmbench:game:journal:${sessionId}`;
}

function parseWitness(value: unknown): JournalWitness | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as JsonObject;
  if (typeof record['ok'] !== 'boolean') return undefined;
  const dedupe = record['dedupe'];
  const details = record['details'];
  const primitiveDetails: Record<string, string | number | boolean> = {};
  if (typeof details === 'object' && details !== null) {
    for (const [key, entry] of Object.entries(details)) {
      if (
        typeof entry === 'string' ||
        typeof entry === 'number' ||
        typeof entry === 'boolean'
      ) {
        primitiveDetails[key] = entry;
      }
    }
  }
  return {
    ok: record['ok'],
    ...(typeof record['name'] === 'string' ? { name: record['name'] } : {}),
    ...(typeof record['code'] === 'string' ? { code: record['code'] } : {}),
    ...(typeof record['callId'] === 'string'
      ? { callId: record['callId'] }
      : {}),
    ...(dedupe === 'fresh' || dedupe === 'cached' || dedupe === 'conflict'
      ? { dedupe }
      : {}),
    ...(record['rolledBack'] === true ? { rolledBack: true } : {}),
    ...(typeof record['failedIndex'] === 'number'
      ? { failedIndex: record['failedIndex'] }
      : {}),
    ...(Array.isArray(record['ignoredArgs'])
      ? {
          ignoredArgs: record['ignoredArgs'].filter(
            (entry): entry is string => typeof entry === 'string',
          ),
        }
      : {}),
    ...(typeof record['stateHash'] === 'string'
      ? { stateHash: record['stateHash'] }
      : {}),
    ...(typeof record['stateHashBefore'] === 'string'
      ? { stateHashBefore: record['stateHashBefore'] }
      : {}),
    ...(Object.keys(primitiveDetails).length === 0
      ? {}
      : { details: primitiveDetails }),
  };
}

function parseEntry(value: unknown): JournalEntry | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as JsonObject;
  if (
    typeof record['id'] !== 'string' ||
    typeof record['at'] !== 'string' ||
    typeof record['day'] !== 'number' ||
    typeof record['phase'] !== 'string' ||
    typeof record['title'] !== 'string' ||
    typeof record['code'] !== 'string' ||
    !Array.isArray(record['lines']) ||
    (record['category'] !== 'crops' &&
      record['category'] !== 'animals' &&
      record['category'] !== 'money' &&
      record['category'] !== 'other')
  ) {
    return undefined;
  }
  return {
    id: record['id'],
    at: record['at'],
    day: record['day'],
    phase: record['phase'],
    title: record['title'],
    code: record['code'],
    lines: record['lines'].filter(
      (line): line is string => typeof line === 'string',
    ),
    category: record['category'],
    ...(typeof record['calls'] === 'string' ? { calls: record['calls'] } : {}),
    ...(Array.isArray(record['witness'])
      ? {
          witness: record['witness'].map(parseWitness).filter(isDefined),
        }
      : {}),
  };
}

export function readJournal(sessionId: string): JournalEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(sessionId));
    if (raw === null) return [];
    const parsed: JsonValue = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(parseEntry).filter(isDefined);
  } catch {
    return [];
  }
}

export function appendJournal(
  sessionId: string,
  entry: Omit<JournalEntry, 'id' | 'at'>,
): JournalEntry[] {
  const next: JournalEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    at: new Date().toISOString(),
  };
  const entries = [next, ...readJournal(sessionId)].slice(0, JOURNAL_LIMIT);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        storageKey(sessionId),
        JSON.stringify(entries),
      );
    } catch {
      // journal persistence is a convenience; storage failure is non-fatal
    }
  }
  return entries;
}
