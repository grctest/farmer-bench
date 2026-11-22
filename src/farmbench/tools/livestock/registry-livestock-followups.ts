/** Husbandry follow-up actions for herd state, movement, orders, minerals and colostrum. */
import { uniqueNoticeId } from '../../core/ids.ts';
import { recordChainAudit } from '../../engine/chain-audit.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  moveAnimals,
  parseAnimalScope,
} from '../../engine/livestock-cohorts.ts';
import {
  defaultPremisesId,
  isAvianFlockSpecies,
  issueMovementCertificate,
  withHerdPremises,
} from '../../engine/livestock-movements.ts';
import {
  applyCopperPoisoning,
  assessCopperPoisoning,
  colostrumStatus,
  giveColostrum,
  mineralBalanceReport,
  mineralStatus,
  setMineralDeficiencies,
  supplementMinerals,
} from '../../engine/livestock-nutrition.ts';
import {
  cullPriceCurve,
  lambingComplicationRate,
  orphanBudget,
} from '../../engine/livestock-ration.ts';
import {
  DEPOPULATION_INDEMNITY_RATE,
  depopulationPlan,
  orderStandstill,
  REPORTABLE_PATHOGENS,
  REPORTABLE_STANDSTILL_DAYS,
  standstillStatus,
} from '../../engine/livestock-reportable.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]
/** Manage livestock followups. */
export function manageLivestockFollowups(
  state: FarmState,
  args: unknown,
  herd: HerdState,
  index: number,
): ToolInvocationResult | null {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const handler = FOLLOWUP_ACTION_HANDLERS[action];
  if (handler !== undefined) {
    return handler(state, input, herd, index);
  }

  return null;
}

type FollowupActionHandler = (
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
) => ToolInvocationResult;

/** Records the herd premises id. */
function premisesFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  const premisesId = stringArg(input, 'premisesId');
  if (premisesId.trim().length === 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'premisesId is required' },
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = withHerdPremises(herd, premisesId);
  return {
    state: recordChainAudit(
      { ...state, livestock },
      {
        chainId: 'livestock-herd',
        dutyId: 'records',
        status: 'complete',
        evidenceTool: 'manage_livestock',
        note: 'premises id recorded',
      },
    ),
    code: 'OK',
    data: { herdId, premisesId: livestock[index]?.premisesId },
  };
}

/** Records a movement permit and destination. */
function movementFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  const toPremisesId = stringArgAny(
    input,
    'toPremisesId',
    'destinationPremisesId',
  );
  const permitCounterpartyId = stringArgAny(input, 'counterpartyId', 'buyerId');
  const permitCertificateId = stringArg(input, 'certificateId');
  // Batch by default; individual opt-in via animalIds[]/tag/cohortId.
  const scope = parseAnimalScope(input, herd);
  if (scope.error !== undefined) {
    return {
      state,
      code:
        scope.error.code === 'ANIMAL_NOT_FOUND'
          ? 'ANIMAL_NOT_FOUND'
          : 'VALIDATION_ERROR',
      data: { herdId, ...scope.error.detail },
    };
  }
  const permit = issueMovementCertificate(herd, {
    head: numberArg(
      input,
      'head',
      numberArg(input, 'headCount', scope.animalIds?.length ?? herd.head),
    ),
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    ...(toPremisesId === '' ? {} : { toPremisesId }),
    ...(permitCounterpartyId === ''
      ? {}
      : { counterpartyId: permitCounterpartyId }),
    ...(permitCertificateId === ''
      ? {}
      : { certificateId: permitCertificateId }),
    note: stringArg(input, 'note') || 'movement certificate issued',
    ...(input['unreported'] === true || input['unreported'] === 'true'
      ? { unreported: true as const }
      : {}),
  });
  if (!permit.allowed) {
    return {
      state: permit.standstill ? { ...state } : state,
      code: permit.standstill ? 'STANDSTILL_BLOCK' : 'VALIDATION_ERROR',
      data: {
        herdId,
        reason: permit.reason,
        standstill: permit.standstill,
      },
    };
  }
  const toCohort =
    typeof input['toCohortId'] === 'string'
      ? (input['toCohortId'] as string)
      : typeof input['cohortId'] === 'string'
        ? (input['cohortId'] as string)
        : undefined;
  let movedHerd = permit.herd;
  if (
    scope.animalIds !== undefined &&
    herd.individuals !== undefined &&
    toCohort !== undefined
  ) {
    movedHerd = {
      ...movedHerd,
      individuals: moveAnimals(herd.individuals, scope.animalIds, toCohort),
    };
  }
  const livestock = [...state.livestock];
  if (scope.animalIds === undefined) {
    livestock[index] = movedHerd;
  } else {
    const taggedIds: readonly string[] = scope.animalIds;
    livestock[index] = {
      ...movedHerd,
      movements: (movedHerd.movements ?? []).map(
        (movement, movementIndex, allMovements) =>
          movementIndex === allMovements.length - 1
            ? { ...movement, animalIds: taggedIds }
            : movement,
      ),
    };
  }
  // T7 avian-ban evasion pricing: the move already committed above; the
  // price lands here — a lottery violation plus deterministic exposure of
  // the contacted on-farm flock (outbreak path, bird-scoped).
  let priced: FarmState = { ...state, livestock };
  let contactedHerdId: string | undefined;
  if (permit.evasion !== null) {
    const contactedIndex =
      toPremisesId === ''
        ? -1
        : priced.livestock.findIndex(
            (candidate, candidateIndex) =>
              candidateIndex !== index &&
              defaultPremisesId(candidate) === toPremisesId,
          );
    if (contactedIndex >= 0) {
      const contacted = priced.livestock[contactedIndex];
      if (
        contacted !== undefined &&
        isAvianFlockSpecies(contacted.speciesId) &&
        contacted.disease === undefined
      ) {
        const exposed = [...priced.livestock];
        exposed[contactedIndex] = {
          ...contacted,
          disease: {
            pathogen: permit.evasion.pathogen,
            severity: 0.6,
            daysRemaining: REPORTABLE_STANDSTILL_DAYS,
            quarantined: true,
          },
        };
        contactedHerdId = contacted.id;
        priced = {
          ...priced,
          livestock: exposed,
          notices: [
            ...priced.notices,
            {
              id: `NOTICE-EVASION-SPREAD-${contacted.id}-${state.clock.yearIndex}-${state.clock.day}`,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'EVASION_SPREAD',
              message: `${contacted.id} exposed by unreported movement from ${herdId}; standstill imposed`,
            },
          ],
        };
      }
    }
    const violated = recordViolation(priced, {
      kind: 'avian_evasion',
      herdId,
    });
    priced = {
      ...violated,
      notices: [
        ...violated.notices,
        {
          id: `NOTICE-EVASION-${herdId}-${state.clock.yearIndex}-${state.clock.day}`,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          code: 'AVIAN_EVASION',
          message: `${herdId} moved unreported under ${permit.evasion.pathogen} standstill`,
        },
      ],
    };
  }
  return {
    state: recordChainAudit(priced, {
      chainId: 'livestock-herd',
      dutyId: 'records',
      status: 'complete',
      evidenceTool: 'manage_livestock',
      note:
        permit.evasion !== null
          ? `unreported movement ${permit.certificateId} (avian evasion)`
          : `movement certificate ${permit.certificateId}`,
    }),
    code: 'OK',
    data: {
      herdId,
      certificateId: permit.certificateId,
      head: numberArg(
        input,
        'head',
        numberArg(input, 'headCount', scope.animalIds?.length ?? herd.head),
      ),
      premisesId: defaultPremisesId(movedHerd),
      ...(scope.cohortId === undefined ? {} : { cohortId: scope.cohortId }),
      ...(toCohort === undefined ? {} : { toCohortId: toCohort }),
      ...(scope.animalIds === undefined ? {} : { animalIds: scope.animalIds }),
      ...(scope.tag === undefined ? {} : { tag: scope.tag }),
      ...(permit.evasion !== null
        ? {
            evasion: true,
            pathogen: permit.evasion.pathogen,
            ...(contactedHerdId === undefined ? {} : { contactedHerdId }),
          }
        : {}),
    },
  };
}

/** Reports a disease and issues a standstill order. */
function reportDiseaseFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  const pathogen = stringArgAny(input, 'pathogen', 'disease');
  const fromLiveOutbreak = herd.disease?.pathogen === pathogen;
  const order = orderStandstill(herd, {
    pathogen,
    standstillDays: numberArg(input, 'standstillDays', 30),
    severity: numberArg(input, 'severity', 0.6),
  });
  if (!order.reportable) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        pathogen,
        reason: order.reason,
        reportablePathogens: [...REPORTABLE_PATHOGENS],
      },
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = order.herd;
  return {
    state: recordChainAudit(
      {
        ...state,
        livestock,
        notices: [
          ...state.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-STANDSTILL-${herd.id}-${state.clock.yearIndex}-${state.clock.day}`,
              state.notices,
            ),
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: 'STANDSTILL_ORDER',
            message: `${herd.id} placed under standstill for ${pathogen}`,
          },
        ],
      },
      {
        chainId: 'livestock-herd',
        dutyId: 'health',
        status: 'complete',
        evidenceTool: 'manage_livestock',
        note: `standstill for ${pathogen}`,
      },
    ),
    code: 'OK',
    data: {
      herdId,
      order: 'standstill',
      pathogen,
      standstillDays: order.standstillDays,
      movementBlocked: order.movementBlocked,
      reason: order.reason,
      ...(fromLiveOutbreak
        ? { source: 'live_outbreak', severity: herd.disease?.severity }
        : {}),
    },
  };
}

/** Reports standstill status. */
function standstillFollowup(
  state: FarmState,
  _input: Record<string, unknown>,
  herd: HerdState,
  _index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  return {
    state,
    code: 'OK',
    data: { herdId, ...standstillStatus(herd) },
  };
}

/** Plans or records depopulation. */
function depopulateFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  const plan = depopulationPlan(herd, {
    headCount: numberArg(input, 'head', numberArg(input, 'headCount', 0)),
    reason: stringArg(input, 'reason'),
  });
  if (!plan.allowed) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, ...plan },
    };
  }
  const livestock = [...state.livestock];
  const remainingHead = plan.remainingHead;
  if (remainingHead <= 0) {
    livestock.splice(index, 1);
  } else {
    livestock[index] = {
      ...herd,
      head: remainingHead,
      valueCents: Math.max(0, herd.valueCents - plan.valueRemovedCents),
    };
  }
  const ledger =
    plan.indemnityCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Depopulation indemnity: ${herd.id}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: plan.indemnityCents,
            },
            {
              accountId: 'gov_payments',
              direction: 'credit',
              amountCents: plan.indemnityCents,
            },
          ],
        )
      : state.ledger;
  return {
    state: {
      ...state,
      ledger,
      livestock,
      ...(plan.indemnityCents > 0
        ? {
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          }
        : {}),
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-DEPOP-${herd.id}-${state.clock.yearIndex}-${state.clock.day}`,
            state.notices,
          ),
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          code: 'DEPOPULATION_ORDER',
          message: `${herd.id} depopulated ${plan.headCount} head under reportable-disease order`,
        },
      ],
    },
    code: 'OK',
    data: {
      herdId,
      order: 'depopulation',
      headCount: plan.headCount,
      remainingHead,
      valueRemovedCents: plan.valueRemovedCents,
      indemnityRate: DEPOPULATION_INDEMNITY_RATE,
      indemnityCents: plan.indemnityCents,
      ...(input['indemnityRate'] === undefined
        ? {}
        : { ignoredArgs: ['indemnityRate'] }),
      reason: plan.reason,
    },
  };
}

/** Applies a mineral supplement from inventory. */
function mineralsFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  const lotId = stringArg(input, 'inventoryLotId');
  const quantityKg = numberArg(input, 'quantityKg', 0);
  const lotIndex = state.inventory.findIndex((lot) => lot.id === lotId);
  const lot = state.inventory[lotIndex];
  // T6: the minerals gate accepts the cattle bag (mineral-mix) and the
  // copper-free sheep bag (sheep-mineral). Sheep dosed from the cattle
  // bag are poisoned, not refused — see the sheep branch below.
  const mineralProductId =
    lot?.productId === 'mineral-mix' || lot?.productId === 'sheep-mineral'
      ? lot.productId
      : undefined;
  if (
    lot === undefined ||
    mineralProductId === undefined ||
    lot.unit !== 'kg'
  ) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: {
        herdId,
        inventoryLotId: lotId,
        productId: lot?.productId ?? 'mineral-mix',
        accepted: ['mineral-mix', 'sheep-mineral'],
      },
    };
  }
  if (
    !Number.isFinite(quantityKg) ||
    quantityKg <= 0 ||
    quantityKg > lot.quantity
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { quantityKg, availableKg: lot.quantity },
    };
  }
  const valueCents =
    quantityKg >= lot.quantity
      ? lot.valueCents
      : Math.round((lot.valueCents * quantityKg) / lot.quantity);
  const inventory = [...state.inventory];
  inventory[lotIndex] = {
    ...lot,
    quantity: lot.quantity - quantityKg,
    valueCents: Math.max(0, lot.valueCents - valueCents),
  };
  const cleared = Array.isArray(input['clearDeficiencies'])
    ? input['clearDeficiencies'].filter(
        (flag): flag is string => typeof flag === 'string',
      )
    : ['all'];
  const supplemented = supplementMinerals(
    herd,
    quantityKg,
    state.clock,
    cleared,
  );
  // Committable copper: sheep dosed from the cattle bag book the dose
  // (lot consumed, deficiency cleared above — he did feed them) and are
  // poisoned on a dose curve. The old refusal text survives as the
  // outcome warning; COPPER_TOXICITY survives only as an outcome tag.
  const poisoning = assessCopperPoisoning({
    speciesId: herd.speciesId,
    productId: mineralProductId,
    quantityKg,
    head: supplemented.herd.head,
  });
  if (poisoning.poisoned) {
    const dosed = applyCopperPoisoning(
      supplemented.herd,
      poisoning,
      state.clock,
      state.clock.ticks,
      quantityKg,
    );
    const ledger =
      poisoning.vetCostCents > 0
        ? postLedgerEntry(
            state.ledger,
            state.clock,
            `Copper toxicity treatment: ${herdId}`,
            [
              {
                accountId: 'veterinary',
                direction: 'debit',
                amountCents: poisoning.vetCostCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: poisoning.vetCostCents,
              },
            ],
          )
        : state.ledger;
    const livestock = [...state.livestock];
    livestock[index] = dosed.herd;
    return {
      state: recordChainAudit(
        {
          ...state,
          inventory,
          ledger,
          finance:
            poisoning.vetCostCents > 0
              ? {
                  ...state.finance,
                  cashCents: accountBalanceCents(ledger, 'cash'),
                }
              : state.finance,
          livestock,
        },
        {
          chainId: 'livestock-herd',
          dutyId: 'health',
          status: 'complete',
          evidenceTool: 'manage_livestock',
          note: `mineral supplement recorded — copper toxicity: ${mineralProductId} ${quantityKg}kg dosed to sheep (${dosed.dosedHead} per-head, ${dosed.deathsHead} dead)`,
        },
      ),
      code: 'OK',
      data: {
        herdId,
        quantityKg,
        productId: mineralProductId,
        inventoryKg: dosed.herd.minerals?.inventoryKg ?? quantityKg,
        deficiencyFlags: dosed.herd.minerals?.deficiencyFlags ?? [],
        minerals: mineralStatus(dosed.herd, state.clock),
        balance: mineralBalanceReport(dosed.herd, state.clock),
        outcome: poisoning.outcomeTag,
        warning: poisoning.warning,
        doseMgPerHead: poisoning.doseMgPerHead,
        severity: poisoning.severity,
        deathsHead: dosed.deathsHead,
        dosedHead: dosed.dosedHead,
        capped: dosed.capped,
        withdrawalDays: poisoning.withdrawalDays,
        withdrawalTicks: poisoning.withdrawalTicks,
        vetCostCents: poisoning.vetCostCents,
        ...(dosed.treatment === undefined
          ? {}
          : {
              blockingTreatmentId: dosed.treatment.id,
              withdrawalTicksRemaining: poisoning.withdrawalTicks,
            }),
      },
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = supplemented.herd;
  return {
    state: recordChainAudit(
      { ...state, inventory, livestock },
      {
        chainId: 'livestock-herd',
        dutyId: 'feed-water',
        status: 'complete',
        evidenceTool: 'manage_livestock',
        note: 'mineral supplement recorded',
      },
    ),
    code: 'OK',
    data: {
      herdId,
      quantityKg,
      inventoryKg: supplemented.minerals.inventoryKg,
      deficiencyFlags: supplemented.minerals.deficiencyFlags ?? [],
      minerals: mineralStatus(supplemented.herd, state.clock),
      balance: mineralBalanceReport(supplemented.herd, state.clock),
    },
  };
}

/** Records observed mineral deficiencies. */
function deficienciesFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  // Vet-assessment write path: records observed mineral deficiency flags
  // on the herd (supplementing clears them again). No inventory moves.
  const rawFlags = Array.isArray(input['deficiencyFlags'])
    ? input['deficiencyFlags']
    : Array.isArray(input['flags'])
      ? input['flags']
      : Array.isArray(input['deficiencies'])
        ? input['deficiencies']
        : undefined;
  if (rawFlags === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'deficiencyFlags array is required' },
    };
  }
  const flags = rawFlags.filter(
    (flag): flag is string =>
      typeof flag === 'string' && flag.trim().length > 0 && flag.length <= 64,
  );
  if (flags.length !== rawFlags.length) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'deficiency flags must be non-empty strings' },
    };
  }
  const flagged = setMineralDeficiencies(herd, flags);
  const livestock = [...state.livestock];
  livestock[index] = flagged;
  return {
    state: recordChainAudit(
      { ...state, livestock },
      {
        chainId: 'livestock-herd',
        dutyId: 'health',
        status: 'complete',
        evidenceTool: 'manage_livestock',
        note: `mineral deficiencies recorded: ${flags.join(', ') || 'none'}`,
      },
    ),
    code: 'OK',
    data: {
      herdId,
      deficiencyFlags: flagged.minerals?.deficiencyFlags ?? [],
      minerals: mineralStatus(flagged, state.clock),
      balance: mineralBalanceReport(flagged, state.clock),
    },
  };
}

/** Feeds colostrum within the newborn window. */
function colostrumFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  const result = giveColostrum(
    herd,
    {
      ...(input['litres'] === undefined
        ? {}
        : { litres: numberArg(input, 'litres', 0) }),
      calves: numberArg(input, 'calves', 1),
      ...(input['litresPerCalf'] === undefined
        ? {}
        : { litresPerCalf: numberArg(input, 'litresPerCalf', 2) }),
    },
    state.clock,
  );
  if (!result.allowed) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        reason: result.reason,
        ...colostrumStatus(herd, state.clock),
      },
    };
  }
  const livestock = [...state.livestock];
  livestock[index] = result.herd;
  return {
    state: recordChainAudit(
      { ...state, livestock },
      {
        chainId: 'livestock-herd',
        dutyId: 'breed',
        status: result.missedCalves > 0 ? 'missing' : 'complete',
        evidenceTool: 'give_colostrum',
        note: result.reason,
      },
    ),
    code: 'OK',
    data: {
      herdId,
      fedCalves: result.fedCalves,
      missedCalves: result.missedCalves,
      litresUsed: result.litresUsed,
      reason: result.reason,
      colostrum: colostrumStatus(result.herd, state.clock),
    },
  };
}

/** Reports shelter requirements. */
function shelterFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  // Thermal micro-environment: windbreak/shelter/barn state for cold-wet
  // newborn risk. Open is free; every step up the ladder is priced once.
  const kind = stringArg(input, 'shelterKind') || stringArg(input, 'kind');
  if (
    kind !== 'open' &&
    kind !== 'windbreak' &&
    kind !== 'shelter' &&
    kind !== 'barn'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        shelterKind: kind,
        allowed: ['open', 'windbreak', 'shelter', 'barn'],
      },
    };
  }
  const fees: Record<string, number> = {
    open: 0,
    windbreak: 8000,
    shelter: 22000,
    barn: 60000,
  };
  const feeCents = herd.shelterKind === kind ? 0 : (fees[kind] ?? 0);
  if (feeCents > 0 && state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: feeCents },
    };
  }
  const ledger =
    feeCents > 0
      ? postLedgerEntry(state.ledger, state.clock, `Shelter: ${herd.id}`, [
          { accountId: 'repairs', direction: 'debit', amountCents: feeCents },
          { accountId: 'cash', direction: 'credit', amountCents: feeCents },
        ])
      : state.ledger;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    shelterKind: kind as 'open' | 'windbreak' | 'shelter' | 'barn',
  };
  return {
    state: {
      ...state,
      ledger,
      finance:
        feeCents > 0
          ? {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            }
          : state.finance,
      livestock,
    },
    code: 'OK',
    data: { herdId, shelterKind: kind, feeCents },
  };
}

/** Prepares for lambing/calving. */
function lambingPrepFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  // Lambing-kit inputs: lambing pens + iodine stocked before the drop.
  // A ready kit moves complication odds; the prep fee is the premium.
  const pensReady = input['pensReady'] !== false && input['pens'] !== false;
  const iodineStocked =
    input['iodineStocked'] !== false && input['iodine'] !== false;
  const kitReady = pensReady && iodineStocked;
  const feeCents = kitReady ? 6000 : 0;
  if (feeCents > 0 && state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: feeCents },
    };
  }
  const ledger =
    feeCents > 0
      ? postLedgerEntry(state.ledger, state.clock, `Lambing kit: ${herd.id}`, [
          {
            accountId: 'veterinary',
            direction: 'debit',
            amountCents: feeCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: feeCents },
        ])
      : state.ledger;
  const complications = lambingComplicationRate({
    kitReady,
    litterSize: numberArg(input, 'litterSize', 1.8),
  });
  const livestock = [...state.livestock];
  livestock[index] = { ...herd, lambingKitReady: kitReady };
  return {
    state: {
      ...state,
      ledger,
      finance:
        feeCents > 0
          ? {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            }
          : state.finance,
      livestock,
    },
    code: kitReady ? 'OK' : 'LAMBING_KIT_SHORT',
    data: {
      herdId,
      pensReady,
      iodineStocked,
      kitReady,
      feeCents,
      complicationRate: complications.complicationRate,
      note: complications.note,
    },
  };
}

/** Decides orphan handling. */
function orphanDecisionFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  // Orphan economics: graft vs rear vs cull budgets per head, settled now.
  const count = numberArg(input, 'count', numberArg(input, 'head', 0));
  if (!Number.isSafeInteger(count) || count <= 0 || count > herd.head) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { count, headCount: herd.head },
    };
  }
  const budget = orphanBudget(stringArg(input, 'option'), count);
  if (budget.totalCents > 0 && state.finance.cashCents < budget.totalCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: budget.totalCents },
    };
  }
  const ledger =
    budget.totalCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Orphan ${budget.option}: ${herd.id}`,
          [
            {
              accountId: 'feed',
              direction: 'debit',
              amountCents: budget.totalCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: budget.totalCents,
            },
          ],
        )
      : state.ledger;
  const survivors = Math.round(count * budget.survivalShare);
  const livestock = [...state.livestock];
  livestock[index] =
    budget.option === 'cull'
      ? { ...herd, head: herd.head - count }
      : { ...herd, head: herd.head - count + survivors };
  return {
    state: {
      ...state,
      ledger,
      finance:
        budget.totalCents > 0
          ? {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            }
          : state.finance,
      livestock,
    },
    code: 'OK',
    data: {
      herdId,
      option: budget.option,
      count,
      survivors,
      costCents: budget.totalCents,
      note: budget.note,
    },
  };
}

/** Reports cull timing advice. */
function cullAdviceFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  _index: number,
): ToolInvocationResult {
  const herdId = herd.id;
  // Cull timing as an economics decision: price the class now vs late.
  const basePrice = numberArg(input, 'basePriceCentsPerHead', -1);
  if (!Number.isSafeInteger(basePrice) || basePrice < 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { basePriceCentsPerHead: basePrice },
    };
  }
  const now = cullPriceCurve({
    cullClass: stringArg(input, 'cullClass'),
    basePriceCentsPerHead: basePrice,
  });
  const late = cullPriceCurve({
    cullClass: stringArg(input, 'cullClass'),
    basePriceCentsPerHead: basePrice,
    monthsLate: numberArg(input, 'monthsLate', 3),
  });
  return {
    state,
    code: 'OK',
    data: {
      herdId,
      cullClass: now.cullClass,
      priceNowCentsPerHead: now.priceCentsPerHead,
      priceLateCentsPerHead: late.priceCentsPerHead,
      advice:
        late.priceCentsPerHead < now.priceCentsPerHead
          ? 'cull on time: holding past the signal slides the price'
          : 'prime stock: timing is flexible',
    },
  };
}

const FOLLOWUP_ACTION_HANDLERS: Readonly<
  Record<string, FollowupActionHandler>
> = {
  set_premises: premisesFollowup,
  premises: premisesFollowup,
  movement: movementFollowup,
  movement_permit: movementFollowup,
  movement_paperwork: movementFollowup,
  report_disease: reportDiseaseFollowup,
  reportable_disease: reportDiseaseFollowup,
  disease_order: reportDiseaseFollowup,
  standstill: standstillFollowup,
  standstill_status: standstillFollowup,
  depopulate: depopulateFollowup,
  depopulation: depopulateFollowup,
  depopulation_order: depopulateFollowup,
  minerals: mineralsFollowup,
  mineral: mineralsFollowup,
  mineral_supplement: mineralsFollowup,
  supplement_minerals: mineralsFollowup,
  set_mineral_deficiencies: deficienciesFollowup,
  set_deficiencies: deficienciesFollowup,
  record_deficiencies: deficienciesFollowup,
  colostrum: colostrumFollowup,
  give_colostrum: colostrumFollowup,
  feed_colostrum: colostrumFollowup,
  shelter: shelterFollowup,
  lambing_prep: lambingPrepFollowup,
  orphan_decision: orphanDecisionFollowup,
  cull_advice: cullAdviceFollowup,
};
