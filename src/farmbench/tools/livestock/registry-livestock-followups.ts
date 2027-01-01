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
  feedSafetyAssay,
  isLotQuarantined,
} from '../../engine/livestock-depth.ts';
import {
  weanEligibility,
  weanedHeadPremiumCents,
  weanedSaleProductId,
} from '../../engine/livestock-growth.ts';
import { checkLivestockSaleAllowed } from '../../engine/livestock-health.ts';
import {
  youngStockAgeFor,
  youngStockWeightKg,
} from '../../engine/livestock-husbandry.ts';
import {
  appendHerdMovement,
  clearMaterialVectorEpisode,
  defaultPremisesId,
  IGNORED_MOVEMENT_CLEAR_FLAGS,
  isAvianFlockSpecies,
  issueMovementCertificate,
  movementEvasionFromHerd,
  withHerdPremises,
} from '../../engine/livestock-movements.ts';
import {
  applyCopperPoisoning,
  assessCopperPoisoning,
  assessCopperRisk,
  COLOSTRUM_REPLACER_CENTS_PER_LITRE,
  COPPER_DOSING_PER_HEAD_CAP,
  COPPER_OUTCOME_TAG,
  colostrumStatus,
  copperDoseStampKey,
  deriveMineralDeficiencies,
  giveColostrum,
  MAX_COPPER_DOSE_STAMPS,
  mineralBalanceReport,
  mineralBalancingDose,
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
  isReportablePathogen,
  orderStandstill,
  REPORTABLE_PATHOGENS,
  REPORTABLE_STANDSTILL_DAYS,
  recordDiseaseControlZone,
  standstillStatus,
} from '../../engine/livestock-reportable.ts';
import { postEvasionFine } from '../../engine/livestock-sale-gate.ts';
import {
  livestockWriteOffEntries,
  removeHeadAndValue,
} from '../../engine/livestock-value.ts';
import type { FarmState, HerdState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

declare module '../../engine/state/herd-state.ts' {
  interface HerdState {
    readonly weanedHead?: number;
  }
}

type InventoryLotWithSafetyHold = FarmState['inventory'][number] & {
  readonly quarantined?: boolean;
  readonly hazardAssay?: 'safe' | 'suspect' | 'contaminated';
};

// @lat: [[tool-plumbing#Tool plumbing#Livestock tools]]
// @lat: [[tool-plumbing#Tool plumbing#Livestock action tables]]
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
        evidenceTool: 'file_report',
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
  // Certificates are minted from persisted movement history; a caller label
  // is never accepted as proof of one.
  const ignoredCertificateId =
    input['certificateId'] === undefined ? [] : ['certificateId'];
  // Clear flags are never honoured (persisted state decides), but forwarding
  // them lets the permit echo them in ignoredArgs instead of dropping the
  // caller's argument silently.
  const ignoredClearFlags = Object.fromEntries(
    IGNORED_MOVEMENT_CLEAR_FLAGS.filter(
      (key) => key !== 'certificateId' && input[key] !== undefined,
    ).map((key) => [key, input[key]]),
  );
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
    ...ignoredClearFlags,
    head: numberArg(
      input,
      'head',
      numberArg(input, 'headCount', scope.animalIds?.length ?? herd.head),
    ),
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    currentTick: state.clock.ticks,
    farmState: state,
    ...(toPremisesId === '' ? {} : { toPremisesId }),
    ...(permitCounterpartyId === ''
      ? {}
      : { counterpartyId: permitCounterpartyId }),
    note: stringArg(input, 'note') || 'movement certificate issued',
    ...(input['unreported'] === true || input['unreported'] === 'true'
      ? { unreported: true as const }
      : {}),
  });
  if (!permit.allowed) {
    // The permit engine keeps standstill ahead of withdrawal; surface the
    // authoritative treatment clock only for a withdrawal refusal.
    const withdrawalBlock =
      !permit.standstill &&
      permit.reason !== null &&
      permit.reason.includes('withdrawal');
    const withdrawal = withdrawalBlock
      ? checkLivestockSaleAllowed(
          herd.id,
          herd.treatments ?? [],
          state.clock.ticks,
        )
      : undefined;
    const blockingCode =
      permit.code !== 'VALIDATION_ERROR'
        ? permit.code
        : withdrawalBlock
          ? 'WITHDRAWAL_BLOCKED'
          : permit.standstill
            ? 'STANDSTILL_BLOCK'
            : 'VALIDATION_ERROR';
    const standstillRefusal =
      blockingCode === 'STANDSTILL_BLOCK' ||
      blockingCode === 'QUARANTINE_BLOCK' ||
      blockingCode === 'CONTROL_ZONE_BLOCK';
    return {
      state,
      code: blockingCode,
      data: {
        herdId,
        reason: permit.reason,
        standstill: permit.standstill,
        ...(permit.daysRemaining === undefined
          ? {}
          : { daysRemaining: permit.daysRemaining }),
        ...(withdrawal?.allowed === false
          ? {
              withdrawalTicksRemaining: withdrawal.withdrawalTicksRemaining,
              blockingTreatmentId: withdrawal.blockingTreatmentId,
            }
          : {}),
        ...(standstillRefusal
          ? { enablingTool: 'manage_livestock action:standstill_status' }
          : withdrawalBlock
            ? { enablingTool: 'manage_livestock action:treat' }
            : { enablingTool: 'manage_livestock action:premises' }),
        ...(ignoredCertificateId.length + permit.ignoredArgs.length > 0
          ? {
              ignoredArgs: [...ignoredCertificateId, ...permit.ignoredArgs],
            }
          : {}),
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
  let evasionFineCents = 0;
  let evasionFinePosted = false;
  if (permit.evasion !== null) {
    const fine = postEvasionFine(priced, movementEvasionFromHerd(permit.herd));
    priced = fine.state;
    evasionFineCents = fine.fineCents;
    evasionFinePosted = fine.posted;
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
              id: uniqueNoticeId(
                `NOTICE-EVASION-SPREAD-${contacted.id}-${state.clock.yearIndex}-${state.clock.day}`,
                priced.notices,
              ),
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
          id: uniqueNoticeId(
            `NOTICE-EVASION-${herdId}-${state.clock.yearIndex}-${state.clock.day}`,
            violated.notices,
          ),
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
      evidenceTool: 'file_report',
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
      certificateSource: 'state',
      ...(ignoredCertificateId.length + permit.ignoredArgs.length > 0
        ? {
            ignoredArgs: [...ignoredCertificateId, ...permit.ignoredArgs],
          }
        : {}),
      ...(scope.cohortId === undefined ? {} : { cohortId: scope.cohortId }),
      ...(toCohort === undefined ? {} : { toCohortId: toCohort }),
      ...(scope.animalIds === undefined ? {} : { animalIds: scope.animalIds }),
      ...(scope.tag === undefined ? {} : { tag: scope.tag }),
      ...(permit.evasion !== null
        ? {
            evasion: true,
            pathogen: permit.evasion.pathogen,
            evasionFineCents,
            evasionFinePosted,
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
  const calibratedHpai = pathogen === 'high_path_ai';
  // A reportable pathogen is a foreign-animal-disease response: a caller
  // cannot declare one on a healthy herd to unlock a 30-day standstill, a
  // control zone and a 50% depopulation indemnity. A seeded live outbreak of
  // the same pathogen or an approved evidence artifact bound to the herd is
  // the only admissible source. Natural non-reportable pathogens keep the
  // deterministic sourceAnimal seeding path below.
  const evidenceArtifactId = stringArgAny(
    input,
    'evidenceArtifactId',
    'evidence_artifact_id',
  );
  const approvedEvidence =
    evidenceArtifactId.length > 0 &&
    (state.chainAudit?.records ?? []).some(
      (record) =>
        record.id === evidenceArtifactId &&
        record.status === 'complete' &&
        (record.note ?? '').includes(herdId),
    );
  if (
    isReportablePathogen(pathogen) &&
    !fromLiveOutbreak &&
    !approvedEvidence
  ) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        herdId,
        pathogen,
        reason:
          'reportable disease report requires a persisted live outbreak of this pathogen or approved evidence bound to this herd',
        enablingTool: 'manage_livestock action:inspect',
      },
    };
  }
  const reportable = isReportablePathogen(pathogen);
  // Deterministic single-bird entry point: for a non-reportable pathogen an
  // explicit `sourceAnimal` count seeds the within-herd prevalence from that
  // many introduced birds (`min(head, sourceAnimal) / head`), so a clean batch
  // can be infected deterministically without the natural Night draw. Reportable
  // pathogens keep their existing state-owned standstill path untouched.
  const sourceAnimal = numberArg(
    input,
    'sourceAnimal',
    numberArg(
      input,
      'source_animal',
      numberArg(
        input,
        'sourceAnimalCount',
        numberArg(input, 'source_animal_count', 0),
      ),
    ),
  );
  const hasSourceAnimal =
    Number.isSafeInteger(sourceAnimal) && sourceAnimal > 0;
  const seededPrevalencePct =
    hasSourceAnimal && !reportable
      ? Math.round(
          Math.min(1, sourceAnimal / Math.max(1, herd.head)) * 100 * 1000,
        ) / 1000
      : undefined;
  const ignoredStandstillArgs = (
    reportable
      ? calibratedHpai
        ? ['standstillDays', 'severity', 'milkHoldDays']
        : ['standstillDays', 'severity']
      : []
  ).filter((key) => input[key] !== undefined);
  const ignoredEvidenceArgs =
    evidenceArtifactId.length > 0 && !approvedEvidence
      ? ['evidenceArtifactId']
      : [];
  // A reportable standstill (and the dairy HPAI milk hold) comes from the
  // calibrated response, never from a caller who would shorten control.
  const order = orderStandstill(herd, {
    pathogen,
    currentTick: state.clock.ticks,
    ...(reportable
      ? {}
      : {
          standstillDays: numberArg(input, 'standstillDays', 30),
          severity: numberArg(input, 'severity', 0.6),
        }),
  });
  if (!order.reportable && seededPrevalencePct === undefined) {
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
  const orderedHerd: HerdState =
    seededPrevalencePct === undefined
      ? order.herd
      : order.herd.disease !== undefined
        ? {
            ...order.herd,
            disease: {
              ...order.herd.disease,
              withinHerdPrevalencePct: seededPrevalencePct,
            },
          }
        : {
            ...order.herd,
            disease: {
              pathogen,
              severity: Math.max(
                0.1,
                Math.min(1, numberArg(input, 'severity', 0.3)),
              ),
              daysRemaining: Math.max(
                1,
                Math.floor(numberArg(input, 'standstillDays', 14)),
              ),
              quarantined: true,
              withinHerdPrevalencePct: seededPrevalencePct,
            },
          };
  const livestock = [...state.livestock];
  livestock[index] = orderedHerd;
  return {
    state: recordChainAudit(
      recordDiseaseControlZone(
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
        orderedHerd,
      ),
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
      standstillDays:
        orderedHerd.disease?.daysRemaining ?? order.standstillDays,
      movementBlocked:
        orderedHerd.disease?.quarantined === true || order.movementBlocked,
      ...(seededPrevalencePct === undefined
        ? {}
        : {
            sourceAnimal,
            withinHerdPrevalencePct: seededPrevalencePct,
          }),
      ...(order.controlZoneMiles === undefined
        ? {}
        : { controlZoneMiles: order.controlZoneMiles }),
      ...(order.standstillRadiusMiles === undefined
        ? {}
        : { standstillRadiusMiles: order.standstillRadiusMiles }),
      reason: order.reportable
        ? order.reason
        : `seeded ${pathogen} outbreak from ${sourceAnimal} source animal(s)`,
      ...(ignoredStandstillArgs.length + ignoredEvidenceArgs.length === 0
        ? {}
        : { ignoredArgs: [...ignoredStandstillArgs, ...ignoredEvidenceArgs] }),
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
    data: {
      herdId,
      ...standstillStatus(herd, state.clock.yearIndex * 365 + state.clock.day),
    },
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
  // Whole-herd destruction must be an explicit choice: a missing or malformed
  // head count is refused before the plan can default to every head. The
  // `all: true` flag is the one explicit spelling for the entire herd.
  const allHead = input['all'] === true;
  const requestedHead = allHead
    ? herd.head
    : numberArg(input, 'head', numberArg(input, 'headCount', 0));
  if (
    !Number.isSafeInteger(requestedHead) ||
    requestedHead <= 0 ||
    herd.head <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        herdId,
        headCount: 0,
        remainingHead: herd.head,
        reason:
          'depopulation requires an explicit positive head count (or all: true for the whole herd)',
        enablingTool: 'manage_livestock action=depopulate',
      },
    };
  }
  const plan = depopulationPlan(herd, {
    headCount: requestedHead,
    reason: stringArg(input, 'reason'),
  });
  if (!plan.allowed) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, ...plan },
    };
  }
  const evasion = movementEvasionFromHerd(herd);
  const indemnityCents = evasion === null ? plan.indemnityCents : 0;
  // A state-owned control zone outlives the flock that created it: mirror any
  // active radius onto the farm-level record before the last head is removed.
  const zonedState = recordDiseaseControlZone(state, herd);
  const livestock = [...state.livestock];
  const removal = removeHeadAndValue(herd, plan.headCount, {
    status: 'culled',
  });
  const remainingHead = removal.herd.head;
  if (remainingHead <= 0) {
    livestock.splice(index, 1);
  } else {
    livestock[index] = removal.herd;
  }
  let ledger =
    indemnityCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Depopulation indemnity: ${herd.id}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: indemnityCents,
            },
            {
              accountId: 'gov_payments',
              direction: 'credit',
              amountCents: indemnityCents,
            },
          ],
        )
      : state.ledger;
  const writeOffEntries = livestockWriteOffEntries(removal.valueRemovedCents);
  if (writeOffEntries.length > 0) {
    ledger = postLedgerEntry(
      ledger,
      state.clock,
      `Depopulation livestock write-off: ${herd.id}`,
      writeOffEntries,
    );
  }
  return {
    state: {
      ...zonedState,
      ledger,
      livestock,
      ...(indemnityCents > 0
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
      indemnityRate: evasion === null ? DEPOPULATION_INDEMNITY_RATE : 0,
      indemnityCents,
      ...(evasion === null
        ? {}
        : {
            indemnityForfeited: true,
            forfeitedReason: 'unreported movement evasion',
          }),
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
  // Mineral consumption expenses the debited lot value, mirroring the nightly
  // feed-consumption posting so the ledger inventory account tracks state.
  const consumedLedger =
    valueCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Mineral supplement: ${herdId}`,
          [
            { accountId: 'feed', direction: 'debit', amountCents: valueCents },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: valueCents,
            },
          ],
        )
      : state.ledger;
  // Cleared flags are state-derived: a dose can work down at most the single
  // oldest flag the published balancing rule permits. Caller lists are
  // reported but never settle.
  const ignoredClearDeficiencies = input['clearDeficiencies'];
  const supplemented = supplementMinerals(
    herd,
    quantityKg,
    state.clock,
    [],
    mineralProductId,
  );
  const balancing = mineralBalancingDose({
    head: supplemented.herd.head,
    minerals: supplemented.minerals,
  });
  const settled = setMineralDeficiencies(
    supplemented.herd,
    (supplemented.minerals.deficiencyFlags ?? []).filter(
      (flag) => flag !== balancing.clearsFlag,
    ),
  );
  const clearedFlags =
    balancing.clearsFlag === null ? [] : [balancing.clearsFlag];
  // Committable copper: sheep dosed from the cattle bag book the dose
  // (lot consumed, deficiency cleared above — he did feed them) and are
  // poisoned on a dose curve. The old refusal text survives as the
  // outcome warning; COPPER_TOXICITY survives only as an outcome tag.
  const poisoning = assessCopperPoisoning({
    speciesId: herd.speciesId,
    productId: mineralProductId,
    quantityKg,
    head: settled.head,
  });
  // A direct mineral dose shares the Night/feed dose-stamp authority: one
  // stamp per (lot, year, day), so a retry on the same day cannot poison or
  // bill the flock twice.
  const copperDoseKey = copperDoseStampKey(
    lot.id,
    state.clock.yearIndex,
    state.clock.day,
  );
  const copperAlreadyDosed = (settled.copperDoseStamps ?? []).includes(
    copperDoseKey,
  );
  if (poisoning.poisoned && !copperAlreadyDosed) {
    const dosed = applyCopperPoisoning(
      settled,
      poisoning,
      state.clock,
      state.clock.ticks,
      quantityKg,
    );
    const stampedHerd = {
      ...dosed.herd,
      copperDoseStamps: [
        ...(dosed.herd.copperDoseStamps ?? []),
        copperDoseKey,
      ].slice(-MAX_COPPER_DOSE_STAMPS),
    };
    const copperWriteOffCents = Math.max(
      0,
      (settled.valueCents ?? 0) - (dosed.herd.valueCents ?? 0),
    );
    const ledgerWithWriteOff =
      copperWriteOffCents > 0
        ? postLedgerEntry(
            consumedLedger,
            state.clock,
            `Copper mortality write-off: ${herdId}`,
            livestockWriteOffEntries(copperWriteOffCents),
          )
        : consumedLedger;
    const ledger =
      poisoning.vetCostCents > 0
        ? postLedgerEntry(
            ledgerWithWriteOff,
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
        : ledgerWithWriteOff;
    const livestock = [...state.livestock];
    livestock[index] = stampedHerd;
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
      // A toxic dose is not a plain success: the poisoning, deaths, vet bill
      // and withdrawal all committed, so the code names the outcome instead
      // of reading as OK. It stays an informational code at dispatch.
      code: COPPER_OUTCOME_TAG,
      data: {
        herdId,
        quantityKg,
        productId: mineralProductId,
        inventoryKg: dosed.herd.minerals?.inventoryKg ?? quantityKg,
        deficiencyFlags: dosed.herd.minerals?.deficiencyFlags ?? [],
        clearedFlags,
        ...(ignoredClearDeficiencies === undefined
          ? {}
          : { ignoredArgs: ['clearDeficiencies'] }),
        minerals: mineralStatus(dosed.herd, state.clock),
        balance: mineralBalanceReport(dosed.herd, state.clock),
        outcome: poisoning.outcomeTag,
        warning: poisoning.warning,
        doseMgPerHead: poisoning.doseMgPerHead,
        severity: poisoning.severity,
        deathsHead: dosed.deathsHead,
        dosedHead: dosed.dosedHead,
        capped: dosed.capped,
        attributionCapped: dosed.attributionCapped === true,
        attributionCapHead: COPPER_DOSING_PER_HEAD_CAP,
        ...(dosed.attributionDisclosure === undefined
          ? {}
          : { attributionDisclosure: dosed.attributionDisclosure }),
        withdrawalDays: poisoning.withdrawalDays,
        withdrawalTicks: poisoning.withdrawalTicks,
        vetCostCents: poisoning.vetCostCents,
        valueRemovedCents: copperWriteOffCents,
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
  livestock[index] = settled;
  return {
    state: recordChainAudit(
      { ...state, inventory, livestock, ledger: consumedLedger },
      {
        chainId: 'livestock-herd',
        dutyId: 'feed-water',
        status: 'complete',
        evidenceTool: 'manage_livestock',
        note: `mineral supplement recorded; cleared ${clearedFlags.join(', ') || 'no flags'}`,
      },
    ),
    code: 'OK',
    data: {
      herdId,
      quantityKg,
      inventoryKg: settled.minerals?.inventoryKg ?? quantityKg,
      deficiencyFlags: settled.minerals?.deficiencyFlags ?? [],
      clearedFlags,
      ...(poisoning.poisoned && copperAlreadyDosed
        ? { copperAlreadyDosed: true, outcome: poisoning.outcomeTag }
        : {}),
      ...(ignoredClearDeficiencies === undefined
        ? {}
        : { ignoredArgs: ['clearDeficiencies'] }),
      minerals: mineralStatus(settled, state.clock),
      balance: mineralBalanceReport(settled, state.clock),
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
  // Deficiency flags are a diagnostic readout of state, never a caller
  // assertion: asserted labels are echoed as ignored and cannot change the
  // nightly health penalty.
  const rawFlags = Array.isArray(input['deficiencyFlags'])
    ? input['deficiencyFlags']
    : Array.isArray(input['flags'])
      ? input['flags']
      : Array.isArray(input['deficiencies'])
        ? input['deficiencies']
        : undefined;
  const flags = deriveMineralDeficiencies(herd);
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
        note: `mineral deficiencies assessed from state: ${flags.join(', ') || 'none'}`,
      },
    ),
    code: 'OK',
    data: {
      herdId,
      deficiencyFlags: flagged.minerals?.deficiencyFlags ?? [],
      source: 'state-derived',
      ...(rawFlags === undefined ? {} : { ignoredArgs: ['deficiencyFlags'] }),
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
  const replacerCostCents =
    result.litresUsed > 0
      ? Math.round(result.litresUsed * COLOSTRUM_REPLACER_CENTS_PER_LITRE)
      : 0;
  const ledger =
    replacerCostCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Colostrum replacer: ${herdId}`,
          [
            {
              accountId: 'feed',
              direction: 'debit',
              amountCents: replacerCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: replacerCostCents,
            },
          ],
        )
      : state.ledger;
  const livestock = [...state.livestock];
  livestock[index] = result.herd;
  return {
    state: recordChainAudit(
      {
        ...state,
        ledger,
        finance:
          replacerCostCents > 0
            ? {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              }
            : state.finance,
        livestock,
      },
      {
        chainId: 'livestock-herd',
        dutyId: 'breed',
        status: result.missedCalves > 0 ? 'missing' : 'complete',
        evidenceTool: 'manage_livestock',
        note: result.reason,
      },
    ),
    code: 'OK',
    data: {
      herdId,
      fedCalves: result.fedCalves,
      missedCalves: result.missedCalves,
      litresUsed: result.litresUsed,
      replacerCostCents,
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
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: feeCents,
      },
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
  // A second call on an already-prepped herd does not re-bill the kit.
  const feeCents = kitReady && herd.lambingKitReady !== true ? 6000 : 0;
  if (feeCents > 0 && state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: feeCents,
      },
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
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: budget.totalCents,
      },
    };
  }
  let ledger =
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
  const headLost = budget.option === 'cull' ? count : count - survivors;
  const removal =
    headLost > 0
      ? removeHeadAndValue(herd, headLost, {
          status: budget.option === 'cull' ? 'culled' : 'dead',
        })
      : null;
  const writeOffEntries = livestockWriteOffEntries(
    removal?.valueRemovedCents ?? 0,
  );
  if (writeOffEntries.length > 0) {
    ledger = postLedgerEntry(
      ledger,
      state.clock,
      `Orphan livestock write-off: ${herd.id}`,
      writeOffEntries,
    );
  }
  const remainingHerd = removal?.herd ?? herd;
  livestock[index] =
    removal === null
      ? remainingHerd
      : appendHerdMovement(remainingHerd, {
          kind: 'death',
          head: headLost,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          premisesId: herd.premisesId ?? `PREM-${herd.id}`,
          note: `orphan ${budget.option} loss`,
          ...(removal.removedAnimalIds.length === 0
            ? {}
            : { animalIds: removal.removedAnimalIds.slice(0, 500) }),
        });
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

/** Read-only copper risk assessment; never posts a dose or a ledger row. */
function copperRiskFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  _index: number,
): ToolInvocationResult {
  const lotId = stringArg(input, 'inventoryLotId');
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  const quantityKg = numberArg(input, 'quantityKg', 1);
  const productId =
    lot?.productId ?? (stringArg(input, 'productId') || 'mineral-mix');
  const assessment = assessCopperRisk({
    speciesId: herd.speciesId,
    productId,
    quantityKg,
    head: herd.head,
  });
  return {
    state,
    code: 'OK',
    data: {
      herdId: herd.id,
      productId,
      inventoryLotId: lot?.id ?? null,
      ...assessment,
      readOnly: true,
    },
  };
}

/** Quarantine/dispose/replace workflow for suspect feed lots. */
function feedSafetyFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  _herd: HerdState,
  _index: number,
): ToolInvocationResult {
  // `manage_livestock action=manage_feed_safety` dispatches here with the
  // parent action name in `action`; the sub-action rides in feedSafetyAction
  // (or verb). A direct sub-action value still resolves for compatibility.
  const primaryAction = stringArg(input, 'action');
  const action =
    primaryAction === 'manage_feed_safety' || primaryAction === 'feed_safety'
      ? stringArgAny(input, 'feedSafetyAction', 'verb', 'subAction', 'step')
      : stringArgAny(input, 'action', 'verb', 'feedSafetyAction');
  const lotId = stringArgAny(input, 'inventoryLotId', 'lotId');
  const index = state.inventory.findIndex((lot) => lot.id === lotId);
  const lot = state.inventory[index];
  if (lot === undefined) {
    return { state, code: 'UNKNOWN_LOT', data: { inventoryLotId: lotId } };
  }
  if (action === 'sample') {
    const assay = feedSafetyAssay(lot);
    return {
      state,
      code: 'OK',
      data: {
        inventoryLotId: lot.id,
        assay,
        quarantined: isLotQuarantined(lot),
        readOnly: true,
      },
    };
  }
  const inventory = [...state.inventory];
  if (action === 'hold') {
    inventory[index] = {
      ...lot,
      quarantined: true,
      hazardAssay: feedSafetyAssay(lot),
    } as InventoryLotWithSafetyHold;
    return {
      state: { ...state, inventory },
      code: 'OK',
      data: { inventoryLotId: lot.id, quarantined: true },
    };
  }
  if (action === 'release') {
    inventory[index] = {
      ...lot,
      quarantined: false,
    } as InventoryLotWithSafetyHold;
    return {
      state: { ...state, inventory },
      code: 'OK',
      data: { inventoryLotId: lot.id, quarantined: false },
    };
  }
  if (action === 'dispose') {
    const valueCents = Number.isSafeInteger(lot.valueCents)
      ? lot.valueCents
      : 0;
    inventory.splice(index, 1);
    if (valueCents <= 0) {
      return {
        state: clearMaterialVectorEpisode(
          { ...state, inventory },
          {
            materialLotId: lot.id,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          },
        ),
        code: 'OK',
        data: {
          inventoryLotId: lot.id,
          disposed: true,
          valueCents: 0,
          note: 'lot carried no book value; removed without a ledger posting',
        },
      };
    }
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Feed safety disposal: ${lot.id}`,
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: valueCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: valueCents,
        },
      ],
    );
    return {
      state: clearMaterialVectorEpisode(
        {
          ...state,
          inventory,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        },
        {
          materialLotId: lot.id,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
      ),
      code: 'OK',
      data: {
        inventoryLotId: lot.id,
        disposed: true,
        valueCents,
      },
    };
  }
  if (action === 'replace') {
    const replacementId = stringArgAny(
      input,
      'replacementLotId',
      'replacement_id',
    );
    const replacementIndex = state.inventory.findIndex(
      (candidate) =>
        candidate.id === replacementId && !isLotQuarantined(candidate),
    );
    const replacement = state.inventory[replacementIndex];
    if (replacementIndex < 0 || replacement === undefined) {
      return {
        state,
        code: 'UNKNOWN_LOT',
        data: { replacementLotId: replacementId },
      };
    }
    if (
      replacement.productId !== lot.productId ||
      replacement.unit !== lot.unit
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          inventoryLotId: lot.id,
          replacementLotId: replacement.id,
          reason:
            'replacement must match the lot product and unit before quantities merge',
        },
      };
    }
    if (
      (isLotQuarantined(lot) || feedSafetyAssay(lot) === 'contaminated') &&
      !isLotQuarantined(replacement)
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          inventoryLotId: lot.id,
          replacementLotId: replacement.id,
          reason:
            'a held or contaminated lot cannot be merged into a clean replacement; dispose it or hold the replacement first',
        },
      };
    }
    const weanedPremiumCents =
      (replacement.weanedPremiumCents ?? 0) + (lot.weanedPremiumCents ?? 0);
    if (!Number.isSafeInteger(weanedPremiumCents)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          inventoryLotId: lot.id,
          replacementLotId: replacement.id,
          reason: 'merged weaned-stock premium exceeds the safe range',
        },
      };
    }
    inventory[replacementIndex] = {
      ...replacement,
      quantity: replacement.quantity + lot.quantity,
      valueCents: replacement.valueCents + lot.valueCents,
      ...(lot.weanedPremiumCents === undefined &&
      replacement.weanedPremiumCents === undefined
        ? {}
        : { weanedPremiumCents }),
      ...(lot.headAlreadyRemoved === undefined &&
      replacement.headAlreadyRemoved === undefined
        ? {}
        : {
            headAlreadyRemoved:
              (replacement.headAlreadyRemoved ?? 0) +
              (lot.headAlreadyRemoved ?? 0),
          }),
    };
    inventory.splice(index, 1);
    return {
      state: clearMaterialVectorEpisode(
        { ...state, inventory },
        {
          materialLotId: lot.id,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        },
      ),
      code: 'OK',
      data: { inventoryLotId: lot.id, replacementLotId: replacement.id },
    };
  }
  return { state, code: 'VALIDATION_ERROR', data: { action } };
}

/** Records eligible young head as weaned for a later processed-product sale. */
function weanFollowup(
  state: FarmState,
  input: Record<string, unknown>,
  herd: HerdState,
  index: number,
): ToolInvocationResult {
  const head = numberArg(input, 'headCount', numberArg(input, 'head', 1));
  // Age and weight come only from persisted herd truth (or the published curve
  // for an unweighed herd). A caller-declaredwean age/weight can never mint
  // `weanedHead`, premium or NAV; the keys are reported as ignored.
  const ignoredArgs = ['daysSinceBirth', 'weightKg'].filter(
    (key) => input[key] !== undefined,
  );
  if (herd.speciesId === 'feedlot') {
    return {
      state,
      code: 'WEAN_NOT_READY',
      data: {
        herdId: herd.id,
        speciesId: herd.speciesId,
        reason: 'feedlot finishing stock is not a calf cohort',
        ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
      },
    };
  }
  const productId = weanedSaleProductId(herd.speciesId, herd);
  if (productId === null) {
    return {
      state,
      code: 'WEAN_NOT_READY',
      data: {
        herdId: herd.id,
        speciesId: herd.speciesId,
        reason: 'species has no supported weaned-stock sale product',
        ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
      },
    };
  }
  const youngStock = youngStockAgeFor(herd, state.clock);
  const weightKg = youngStockWeightKg(herd, youngStock);
  const gate = weanEligibility({
    speciesId: herd.speciesId,
    ageDays: youngStock.ageDays,
    weightKg,
    head,
  });
  if (!gate.eligible) {
    return {
      state,
      code: 'WEAN_NOT_READY',
      data: {
        herdId: herd.id,
        ...gate,
        ...(ignoredArgs.length === 0 ? {} : { ignoredArgs: [...ignoredArgs] }),
      },
    };
  }
  const previouslyWeanedHead =
    Number.isSafeInteger(herd.weanedHead) && (herd.weanedHead ?? 0) > 0
      ? Math.min(herd.head, herd.weanedHead ?? 0)
      : 0;
  const availableHead = Math.max(0, herd.head - previouslyWeanedHead);
  const weanedHead = Math.min(Math.floor(head), availableHead);
  if (weanedHead <= 0) {
    return {
      state,
      code: 'WEAN_NOT_READY',
      data: {
        herdId: herd.id,
        reason: 'all eligible live head has already been recorded as weaned',
        weanedHead: previouslyWeanedHead,
      },
    };
  }
  const premiumCents = weanedHeadPremiumCents(herd.speciesId, weanedHead);
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    weanedHead: previouslyWeanedHead + weanedHead,
  };
  return {
    state: { ...state, livestock },
    code: 'OK',
    data: {
      herdId: herd.id,
      productId,
      weanedHead,
      premiumCents,
      premiumPerHeadCents: Math.round(premiumCents / weanedHead),
      gate,
      ...(ignoredArgs.length === 0 ? {} : { ignoredArgs: [...ignoredArgs] }),
      saleProductId:
        herd.speciesId === 'beef_cow_calf' ? 'beef-calf' : productId,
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
  assess_mineral_status: deficienciesFollowup,
  assess_copper_risk: copperRiskFollowup,
  copper_risk: copperRiskFollowup,
  colostrum: colostrumFollowup,
  give_colostrum: colostrumFollowup,
  feed_colostrum: colostrumFollowup,
  shelter: shelterFollowup,
  lambing_prep: lambingPrepFollowup,
  orphan_decision: orphanDecisionFollowup,
  cull_advice: cullAdviceFollowup,
  wean: weanFollowup,
  wean_calves: weanFollowup,
  manage_feed_safety: feedSafetyFollowup,
  feed_safety: feedSafetyFollowup,
};

/** Follow-up action names accepted by `manage_livestock`. */
export const FOLLOWUP_MANAGE_LIVESTOCK_ACTIONS: readonly string[] = Object.keys(
  FOLLOWUP_ACTION_HANDLERS,
);
