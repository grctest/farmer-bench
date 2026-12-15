// @lat: [[operator-dashboard#Web client#Game logic#Language and journal]]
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
  HONEY_WITHDRAWAL_ACTIVE: 'A hive treatment withdrawal blocks this honey sale.',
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
    'That wildlife control is already installed on this field; strengthen or remove the existing one.',
  BELOW_ECONOMIC_THRESHOLD:
    'Pressure is below the break-even threshold: this control costs more than the damage it prevents. Scout again or install with the override.',
  RECORD_CAP_EXCEEDED: 'The record limit is reached; settle or archive first.',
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
    'Already enrolled. Open the existing contract in the Programs desk instead of applying again.',
  ALREADY_FILED:
    'This application is already on file. Check its status in the Programs desk.',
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
  UNKNOWN_PROGRAM:
    'That program was not recognized. Check the Programs desk.',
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
  CROP_NOT_MATURE: 'The crop is not mature yet. Wait for it to ripen, then retry.',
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
  LABEL_VIOLATION:
    'The label does not allow this rate, crop or timing. Check the product label before applying.',
  DRIFT_RISK_EXCEEDED:
    'Drift risk is above the allowed limit. Wait for calmer wind or widen the buffer.',
  INVALID_COUNTERPARTY:
    'That counterparty cannot take this action. Pick a valid neighbour, buyer or organization.',
  INTAKE_CAPACITY_EXCEEDED:
    'The intake is full for today. Wait for the daily reset or split the delivery.',
  CAPACITY_EXCEEDED:
    'This needs more owner hours than remain today. Nothing was paid. Try a shorter job or tomorrow.',
  NO_WORK_EVIDENCE:
    'Custom-work pay needs a completed harvest work order bound to a machine. Nothing was paid.',
  NO_OFFER:
    'No published custom-work offer matches this call. Quote the offers first.',
  ALREADY_ACCEPTED:
    'This job was already accepted; the earlier settlement stands.',
  UNKNOWN_LEASE: 'That lease was not found. Check the Land desk for the lease id.',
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
    'That field already carries this device. One probe per field; replace the existing one instead.',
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
  DYSTOCIA: 'A difficult birth is in progress. Assist the calving.',
  CALVING_RISK:
    'The dam-side calving risk is high. Check the sire/dam match before the due date.',
  COLOSTRUM_WINDOW_OPEN:
    'Newborns are inside the colostrum window. Feed colostrum now.',
  CARE_OVERDUE: 'A care task is overdue. Attend the herd.',
  HERD_INFECTION:
    'An infection is spreading in the herd. Treat it or call a vet.',
  HERD_HUNGER_THIRST:
    'The herd is short on feed or water. Refill reserves.',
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
  STORAGE_FULL: 'All storage is full. Sell or move grain before harvesting more.',
  MYCOTOXIN_RISK:
    'Moisture and wet holding put this lot at mycotoxin risk. Dry it and test before sale.',
  UNSELLABLE_CROP:
    'This crop has no quoted price and cannot settle as a saleable lot.',
  CROP_QUALITY_REFUSED:
    'The lot failed the crop-quality check. Inspect it before offering it again.',
  NO_CONTRACT:
    'This crop needs a signed buyer contract before it can be sold.',
  QUALITY_REFUSED: 'The lot was refused on quality. Inspect and re-grade it.',
  LOT_REFUSED: 'The lot was refused. Read the refusal reason before retrying.',
  LOT_BLOCKED: 'The lot is blocked from sale. Clear the block first.',
  LOT_QUARANTINED: 'The lot is quarantined and cannot be sold.',
  UNACCEPTED_GRADE: 'The buyer does not accept this grade. Improve or re-grade it.',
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
  DEAD_FISH_NOT_SALEABLE: 'Dead fish cannot be sold. Remove them from the pond.',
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
    /(market|sell|buy|price|financ|loan|ledger|tax|contract|elevator|input|rent|lease|insurance)/.test(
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
  const record = value as Record<string, unknown>;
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
  const record = value as Record<string, unknown>;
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
          witness: record['witness']
            .map(parseWitness)
            .filter((entry): entry is JournalWitness => entry !== undefined),
        }
      : {}),
  };
}

export function readJournal(sessionId: string): JournalEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(sessionId));
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(parseEntry)
      .filter((entry): entry is JournalEntry => entry !== undefined);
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
