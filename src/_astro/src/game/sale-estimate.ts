import type { ReceiptRow } from '@/components/common/game-ui';
import { money } from '@/lib/format';
import type { SaleableLotView } from './desk-views';
import type { SaleGateBlock, SaleGateView } from './herd-plan';

// @lat: [[web-client#Web client#Game logic#Sale estimate]]
export interface SaleLadderRow {
  readonly label: string;
  readonly value: string;
}

export interface SaleEstimate {
  readonly rows: readonly ReceiptRow[];
  readonly ladder: readonly SaleLadderRow[];
  readonly netCents: number;
  readonly grossCents: number;
  readonly haircutCentsPerUnit: number;
}

function share(value: number): string {
  return `${Math.round(value * 10_000) / 100}%`;
}

function multiplier(value: number): string {
  return `×${Math.round(value * 100) / 100}`;
}

/**
 * Frontend estimate from the engine's per-lot quote; never a settlement.
 *
 * Each named row is a factor the engine publishes on the lot (grade rate,
 * standing multiplier, moisture, dockage). The cents haircut stays a single
 * engine-quote line because the engine does not publish its exact split -
 * the rates explain the quote, they do not re-price it.
 */
export function estimateSale(
  lot: SaleableLotView,
  quantity = lot.quantity,
  standingOverride?: number,
): SaleEstimate {
  const base = lot.basePriceCentsPerUnit;
  const net = lot.netQuoteCentsPerUnit;
  const shownQuantity = Math.min(Math.max(0, quantity), lot.quantity);
  const haircut = Math.max(0, base - net);
  const grossCents = Math.round(shownQuantity * base);
  const netCents = Math.round(shownQuantity * net);
  const gradeRate = lot.gradeDiscountRate ?? 0;
  const standing = standingOverride ?? lot.buyerStandingMultiplier;
  const moistureDiscount = lot.moistureDiscountCents ?? null;
  const rows: ReceiptRow[] = [
    { label: 'Quantity', value: `${shownQuantity} ${lot.unit}` },
    { label: 'Base price', value: `${money(base)}/${lot.unit}` },
    ...(gradeRate > 0
      ? [
          {
            label: `Grade discount (${lot.grade ?? 'ungraded'})`,
            value: `-${share(gradeRate)}`,
            kind: 'debit' as const,
          },
        ]
      : []),
    ...(standing === undefined || standing === 1
      ? []
      : [
          {
            label: 'Buyer standing',
            value: multiplier(standing),
            kind: (standing < 1 ? 'debit' : 'credit') as ReceiptRow['kind'],
          },
        ]),
    ...(lot.moisturePct === null
      ? []
      : [
          {
            label: 'Moisture',
            value: `${lot.moisturePct}%${
              lot.projectedMoisturePct === undefined ||
              lot.projectedMoisturePct === null
                ? ''
                : ` (projected ${lot.projectedMoisturePct}%)`
            }`,
          },
        ]),
    ...(moistureDiscount === null
      ? []
      : [
          {
            label: 'Moisture discount',
            value: `-${money(moistureDiscount)}`,
            kind: 'debit' as const,
          },
        ]),
    ...((lot.dockagePct ?? 0) > 0
      ? [
          {
            label: 'Dockage',
            value: share(lot.dockagePct ?? 0),
            kind: 'debit' as const,
          },
        ]
      : []),
    ...((lot.binMixingDockagePct ?? 0) > 0
      ? [
          {
            label: 'Bin mixing',
            value: share(lot.binMixingDockagePct ?? 0),
            kind: 'debit' as const,
          },
        ]
      : []),
    ...(haircut === 0
      ? []
      : [
          {
            label: 'Haircut (engine quote)',
            value: `-${money(haircut)}/${lot.unit}`,
            kind: 'debit' as const,
          },
        ]),
    {
      label: 'Gross at base price',
      value: money(grossCents),
      kind: 'credit' as const,
    },
    { label: 'Net quote', value: `${money(net)}/${lot.unit}` },
  ];
  const ladder: SaleLadderRow[] = [
    { label: 'Base', value: `${money(base)}/${lot.unit}` },
    {
      label: 'Grade',
      value:
        gradeRate > 0
          ? `${lot.grade ?? 'ungraded'} · -${share(gradeRate)}`
          : (lot.grade ?? 'ungraded'),
    },
    {
      label: 'Standing',
      value: standing === undefined ? 'not published' : multiplier(standing),
    },
    { label: 'Net', value: `${money(net)}/${lot.unit}` },
  ];
  return {
    rows,
    ladder,
    netCents,
    grossCents,
    haircutCentsPerUnit: haircut,
  };
}

/** The published moisture gates for one crop, from the catalogue handling profile. */
export interface GrainMoistureGate {
  readonly severeMoisturePct?: number;
  readonly dryingGatePct?: number;
  /** Catalog commodity reference price for the crop, when published. */
  readonly referencePriceCentsPerUnit?: number;
  readonly referencePriceUnit?: string;
}

/**
 * Moisture gates per crop from the crops the context publishes. Reads the
 * catalogue numbers only; a crop without a handling profile gets no entry.
 */
export function grainMoistureGates(
  crops: readonly unknown[],
): ReadonlyMap<string, GrainMoistureGate> {
  const gates = new Map<string, GrainMoistureGate>();
  for (const raw of crops) {
    if (typeof raw !== 'object' || raw === null) continue;
    const row = raw as Record<string, unknown>;
    const cropId = row['cropId'];
    if (typeof cropId !== 'string' || cropId.length === 0) continue;
    const handling = row['handling'];
    if (typeof handling !== 'object' || handling === null) continue;
    const h = handling as Record<string, unknown>;
    const severe =
      typeof h['severeMoisturePct'] === 'number'
        ? h['severeMoisturePct']
        : undefined;
    const drying =
      typeof h['dryingGatePct'] === 'number' ? h['dryingGatePct'] : undefined;
    const reference =
      typeof row['referencePriceCentsPerUnit'] === 'number'
        ? row['referencePriceCentsPerUnit']
        : undefined;
    const referenceUnit =
      typeof row['referencePriceUnit'] === 'string'
        ? row['referencePriceUnit']
        : undefined;
    if (
      severe === undefined &&
      drying === undefined &&
      reference === undefined
    ) {
      continue;
    }
    gates.set(cropId, {
      ...(severe === undefined ? {} : { severeMoisturePct: severe }),
      ...(drying === undefined ? {} : { dryingGatePct: drying }),
      ...(reference === undefined
        ? {}
        : { referencePriceCentsPerUnit: reference }),
      ...(referenceUnit === undefined
        ? {}
        : { referencePriceUnit: referenceUnit }),
    });
  }
  return gates;
}

/**
 * Ordered sale gate for one grain, flower or product lot, built only from the
 * fields the saleable-lot row publishes. Contract terms, buyer screening and
 * residue tests are resolved by the sale outlet, so they stay `not-published`
 * here instead of being reconstructed.
 */
export function grainSaleGate(
  lot: SaleableLotView,
  gate: GrainMoistureGate = {},
): SaleGateView {
  const moisture = lot.moisturePct;
  const blocks: SaleGateBlock[] = [
    {
      id: 'contract',
      label: 'Buyer contract',
      status: 'not-published',
      detail:
        'Contract requirements are resolved by the sale outlet, not the lot row; a refusal names the contract it needs.' +
        (gate.referencePriceCentsPerUnit === undefined
          ? ''
          : ` Commodity reference ${money(gate.referencePriceCentsPerUnit)}/${gate.referencePriceUnit ?? lot.unit}.`),
    },
    ...(lot.pledged === true ||
    lot.lienReleased === true ||
    lot.lienTool !== undefined
      ? [
          lot.pledged === true && lot.lienReleased !== true
            ? {
                id: 'lien' as const,
                label: 'Collateral lien',
                status: 'blocked' as const,
                detail:
                  'The lender holds a lien on this lot; release or pay off the lien before staging it for sale.',
                remedy: lot.lienTool ?? 'pay_off_lien',
              }
            : {
                id: 'lien' as const,
                label: 'Collateral lien',
                status: 'open' as const,
                detail: 'The lender has released its lien on this lot.',
              },
        ]
      : []),
    lot.phiViolated
      ? {
          id: 'phi',
          label: 'Pre-harvest interval',
          status: 'blocked',
          detail:
            'The pre-harvest interval is still running; this lot cannot be sold until it clears.',
        }
      : {
          id: 'phi',
          label: 'Pre-harvest interval',
          status: 'open',
        },
    lot.traceable === true
      ? {
          id: 'traceability',
          label: 'Traceability',
          status: 'open',
          detail: 'Lineage is complete for this lot.',
        }
      : lot.traceable === false
        ? {
            id: 'traceability',
            label: 'Traceability',
            status: 'blocked',
            detail: 'The lot is missing traceability records.',
          }
        : {
            id: 'traceability',
            label: 'Traceability',
            status: 'not-published',
            detail:
              'The lot row does not publish a traceability flag for this product.',
          },
    lot.unit !== 'bu'
      ? {
          id: 'moisture',
          label: 'Moisture',
          status: 'not-published',
          detail: `The moisture gate applies to bushel lots; this lot sells in ${lot.unit}.`,
        }
      : moisture === null
        ? {
            id: 'moisture',
            label: 'Moisture',
            status: 'not-published',
            detail: 'No moisture reading is published for this lot.',
          }
        : gate.severeMoisturePct === undefined
          ? {
              id: 'moisture',
              label: 'Moisture',
              status: 'not-published',
              detail:
                'The crop catalogue publishes no severe-moisture gate for this crop.',
            }
          : moisture > gate.severeMoisturePct
            ? {
                id: 'moisture',
                label: 'Moisture',
                status: 'blocked',
                detail: `${moisture}% is above the ${gate.severeMoisturePct}% reject gate.`,
                remedy: 'Dry the batch in the Storage desk',
              }
            : gate.dryingGatePct !== undefined && moisture > gate.dryingGatePct
              ? {
                  id: 'moisture',
                  label: 'Moisture',
                  status: 'warn',
                  detail: `${moisture}% is above the ${gate.dryingGatePct}% drying gate; the outlet dries or discounts it.`,
                }
              : {
                  id: 'moisture',
                  label: 'Moisture',
                  status: 'open',
                  detail: `${moisture}% is inside the ${gate.severeMoisturePct}% gate.`,
                },
    lot.sampleGradeSuspected
      ? {
          id: 'sample-grade',
          label: 'Sample grade',
          status: 'warn',
          detail:
            'The engine suspects a sample grade; inspection may re-grade this lot.',
        }
      : { id: 'sample-grade', label: 'Sample grade', status: 'open' },
    lot.fusariumRejected === true
      ? {
          id: 'don',
          label: 'Fusarium / DON',
          status: 'blocked',
          detail:
            'The head-blight window rejected this lot for DON risk at harvest; it cannot be staged for a malting sale.',
        }
      : lot.donRiskPct === undefined || lot.donRiskPct === null
        ? {
            id: 'don',
            label: 'Fusarium / DON',
            status: 'not-published',
            detail: 'No DON risk reading is published for this lot.',
          }
        : lot.donRiskPct > 0
          ? {
              id: 'don',
              label: 'Fusarium / DON',
              status: 'warn',
              detail: `Fusarium/DON risk ${lot.donRiskPct}% at harvest; a malting buyer may discount or reject it.`,
            }
          : {
              id: 'don',
              label: 'Fusarium / DON',
              status: 'open',
              detail: 'No fusarium/DON risk was recorded at harvest.',
            },
    {
      id: 'buyer-test',
      label: 'Buyer residue test',
      status: 'not-published',
      detail:
        'Residue and antibiotic screens run at settlement; the sale response reports the outcome.',
    },
  ];
  return {
    blocked: blocks.some((block) => block.status === 'blocked'),
    blocks,
  };
}
