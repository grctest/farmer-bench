/** Husbandry follow-up actions for herd state, movement, orders, minerals and colostrum. */
import { recordChainAudit } from '../engine/chain-audit.ts';
import { accountBalanceCents, post } from '../engine/ledger.ts';
import { moveAnimals, parseAnimalScope } from '../engine/livestock-cohorts.ts';
import {
  defaultPremisesId,
  issueMovementCertificate,
  withHerdPremises,
} from '../engine/livestock-movements.ts';
import {
  colostrumStatus,
  giveColostrum,
  mineralStatus,
  supplementMinerals,
} from '../engine/livestock-nutrition.ts';
import {
  cullPriceCurve,
  lambingComplicationRate,
  orphanBudget,
} from '../engine/livestock-ration.ts';
import {
  depopulationPlan,
  orderStandstill,
  standstillStatus,
} from '../engine/livestock-reportable.ts';
import type { FarmState, HerdState } from '../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';

/** Manage livestock followups. */
export function manageLivestockFollowups(
  state: FarmState,
  args: unknown,
  herd: HerdState,
  index: number,
): ToolInvocationResult | null {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const herdId = herd.id;
  if (action === 'set_premises' || action === 'premises') {
    const premisesId = stringArgAny(input, 'premisesId', 'premises_id');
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

  if (
    action === 'movement' ||
    action === 'movement_permit' ||
    action === 'movement_paperwork'
  ) {
    const toPremisesId = stringArgAny(
      input,
      'toPremisesId',
      'destinationPremisesId',
    );
    const permitCounterpartyId = stringArgAny(
      input,
      'counterpartyId',
      'buyerId',
    );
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
      typeof input.toCohortId === 'string'
        ? (input.toCohortId as string)
        : typeof input.cohortId === 'string'
          ? (input.cohortId as string)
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
        movements: (movedHerd.movements ?? []).map((m, i, arr) =>
          i === arr.length - 1 ? { ...m, animalIds: taggedIds } : m,
        ),
      };
    }
    return {
      state: recordChainAudit(
        { ...state, livestock },
        {
          chainId: 'livestock-herd',
          dutyId: 'records',
          status: 'complete',
          evidenceTool: 'manage_livestock',
          note: `movement certificate ${permit.certificateId}`,
        },
      ),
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
        ...(scope.animalIds === undefined
          ? {}
          : { animalIds: scope.animalIds }),
        ...(scope.tag === undefined ? {} : { tag: scope.tag }),
      },
    };
  }

  if (
    action === 'report_disease' ||
    action === 'reportable_disease' ||
    action === 'disease_order'
  ) {
    const pathogen = stringArgAny(input, 'pathogen', 'disease');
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
          reportablePathogens: [
            'foot_and_mouth',
            'tuberculosis',
            'brucellosis',
            'anthrax',
            'scrapie',
            'bse',
          ],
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
              id: `NOTICE-STANDSTILL-${herd.id}-${state.clock.yearIndex}-${state.clock.day}`,
              day: state.clock.day,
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
      },
    };
  }

  if (action === 'standstill' || action === 'standstill_status') {
    return {
      state,
      code: 'OK',
      data: { herdId, ...standstillStatus(herd) },
    };
  }

  if (
    action === 'depopulate' ||
    action === 'depopulation' ||
    action === 'depopulation_order'
  ) {
    const plan = depopulationPlan(herd, {
      headCount: numberArg(input, 'head', numberArg(input, 'headCount', 0)),
      reason: stringArg(input, 'reason'),
      ...(input.indemnityRate === undefined
        ? {}
        : { indemnityRate: numberArg(input, 'indemnityRate', 0.5) }),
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
        ? post(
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
            id: `NOTICE-DEPOP-${herd.id}-${state.clock.yearIndex}-${state.clock.day}`,
            day: state.clock.day,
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
        indemnityCents: plan.indemnityCents,
        reason: plan.reason,
      },
    };
  }

  if (
    action === 'minerals' ||
    action === 'mineral' ||
    action === 'mineral_supplement' ||
    action === 'supplement_minerals'
  ) {
    const lotId = stringArg(input, 'inventoryLotId');
    const quantityKg = numberArg(input, 'quantityKg', 0);
    const lotIndex = state.inventory.findIndex((lot) => lot.id === lotId);
    const lot = state.inventory[lotIndex];
    if (
      lot === undefined ||
      lot.productId !== 'mineral-mix' ||
      lot.unit !== 'kg'
    ) {
      return {
        state,
        code: 'INSUFFICIENT_INVENTORY',
        data: { herdId, inventoryLotId: lotId, productId: 'mineral-mix' },
      };
    }
    // Copper toxicity: cattle mineral fed to sheep kills. Sheep need a
    // copper-free mineral SKU (catalog seam request); the attempt is
    // refused and the deficiency stays on the books.
    if (herd.speciesId === 'sheep') {
      const livestock = [...state.livestock];
      livestock[index] = {
        ...herd,
        healthPct: Math.max(0, (herd.healthPct ?? 100) - 4),
      };
      return {
        state: { ...state, livestock },
        code: 'COPPER_TOXICITY',
        data: {
          herdId,
          speciesId: herd.speciesId,
          reason:
            'cattle mineral fed to sheep: copper toxicity; use a copper-free sheep mineral',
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
    const cleared = Array.isArray(input.clearDeficiencies)
      ? input.clearDeficiencies.filter(
          (flag): flag is string => typeof flag === 'string',
        )
      : ['all'];
    const supplemented = supplementMinerals(
      herd,
      quantityKg,
      state.clock,
      cleared,
    );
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
      },
    };
  }

  if (
    action === 'colostrum' ||
    action === 'give_colostrum' ||
    action === 'feed_colostrum'
  ) {
    const result = giveColostrum(
      herd,
      {
        ...(input.litres === undefined
          ? {}
          : { litres: numberArg(input, 'litres', 0) }),
        calves: numberArg(input, 'calves', 1),
        ...(input.litresPerCalf === undefined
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

  if (action === 'shelter') {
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
        ? post(state.ledger, state.clock, `Shelter: ${herd.id}`, [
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

  if (action === 'lambing_prep') {
    // Lambing-kit inputs: lambing pens + iodine stocked before the drop.
    // A ready kit moves complication odds; the prep fee is the premium.
    const pensReady = input.pensReady !== false && input.pens !== false;
    const iodineStocked =
      input.iodineStocked !== false && input.iodine !== false;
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
        ? post(state.ledger, state.clock, `Lambing kit: ${herd.id}`, [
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

  if (action === 'orphan_decision') {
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
        ? post(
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

  if (action === 'cull_advice') {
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

  return null;
}
