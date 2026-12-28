import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { seedDesk } from '@/game/desk-views';
import { fieldEntityLabel } from '@/game/entity-label';
import { money } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Seed production card]]
const MUTED = 'text-muted-foreground';
const HEAD =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

function pct(value: number | undefined): string {
  return value === undefined ? 'Not published' : `${(value * 100).toFixed(1)}%`;
}

/**
 * The seed contract id a lot's programme settles against, so the Sell form
 * can be prefilled instead of asking the player to find a contract id.
 */
export function seedContractForLot(
  lot: { readonly programmeId?: string },
  tickets: readonly {
    readonly contractId: string;
    readonly programmeId: string;
    readonly status: string;
  }[],
): string | undefined {
  if (lot.programmeId === undefined) return undefined;
  return tickets.find(
    (entry) =>
      entry.programmeId === lot.programmeId && entry.status !== 'cancelled',
  )?.contractId;
}

/**
 * Seed board: one row per seed lot with its SKU, purity, isolation, refuge and
 * licence state, then the saved-seed alert with the relicense path. Every gate
 * value comes from the server projection; a breach consequence the engine
 * decides at settlement prints `Not published` instead of a guess.
 */
export function SeedProductionCard({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const seed = seedDesk(context);
  const relicense = actions.find(
    (action) => action.toolName === 'relicense_seed',
  );
  const isolation = actions.find(
    (action) => action.toolName === 'record_isolation',
  );
  const sell = actions.find((action) => action.id === 'settle-specialty');
  if (seed === undefined) {
    return (
      <section>
        <h4 className={HEAD}>Seed production</h4>
        <p className={`text-xs ${MUTED}`}>
          No seed lots yet. Plant an approved seed SKU to start a seed crop.
        </p>
      </section>
    );
  }
  // Resolve engine seed lots to catalog product names; the raw ids stay in
  // the row titles so support can still match the wire value.
  const productName = (productId: string): string =>
    context.products.find((product) => product.productId === productId)
      ?.name ?? productId;
  return (
    <section>
      <h4 className={HEAD}>Seed production</h4>
      <div className="mb-1 flex flex-wrap gap-1.5">
        <Badge variant="outline">
          {seed.lots.length} lot{seed.lots.length === 1 ? '' : 's'}
        </Badge>
        <Badge variant={seed.savedSeedHolds > 0 ? 'destructive' : 'outline'}>
          {seed.savedSeedHolds} saved-seed hold
          {seed.savedSeedHolds === 1 ? '' : 's'}
        </Badge>
        <Badge variant={seed.purityBreaches > 0 ? 'destructive' : 'outline'}>
          {seed.purityBreaches} purity breach
          {seed.purityBreaches === 1 ? '' : 'es'}
        </Badge>
        {seed.fineCents === 0 ? null : (
          <Badge variant="destructive">Fines {money(seed.fineCents)}</Badge>
        )}
      </div>
      <div className="space-y-2">
        {seed.lots.map((lot) => {
          const failed = [
            ...(lot.isolationMet === false ? ['isolation'] : []),
            ...(lot.refugeMet === false ? ['refuge'] : []),
            ...(lot.offTypeMet === false ? ['off-type'] : []),
          ];
          const ticket = (() => {
            const contractId = seedContractForLot(lot, seed.tickets);
            return contractId === undefined
              ? undefined
              : { contractId };
          })();
          return (
            <div key={lot.lotId} className="space-y-1 rounded border p-2">
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-medium" title={lot.lotId}>
                  {productName(lot.productId)}
                </span>
                {lot.variety === undefined ? null : (
                  <span className={MUTED}>{lot.variety}</span>
                )}
                <Badge
                  variant={
                    lot.skuApproved === false ? 'destructive' : 'outline'
                  }
                  title={lot.approvedSkuId ?? lot.lotId}
                >
                  {lot.approvedSkuId === undefined
                    ? 'No SKU recorded'
                    : `SKU ${lot.approvedSkuId}`}
                  {lot.skuApproved === false ? ' · not approved' : ''}
                </Badge>
                {lot.varietyApproved === false ? (
                  <Badge variant="destructive">Variety not approved</Badge>
                ) : null}
                <span className="tabular-nums">
                  {lot.quantity} {lot.unit}
                </span>
                <span className="tabular-nums">{money(lot.valueCents)}</span>
                {lot.fieldId === undefined ? null : (
                  <span className={MUTED} title={lot.fieldId}>
                    {fieldEntityLabel({ fieldId: lot.fieldId })}
                  </span>
                )}
              </div>
              <div className={`flex flex-wrap gap-x-3 gap-y-0.5 ${MUTED}`}>
                <span>Purity {pct(lot.purity)}</span>
                <span>
                  Isolation{' '}
                  {lot.isolationMeasuredM === undefined ||
                  lot.isolationRequiredM === undefined
                    ? 'Not published'
                    : `${lot.isolationMeasuredM} m of ${lot.isolationRequiredM} m - ${lot.isolationMet === true ? 'met' : 'short'}`}
                </span>
                <span>
                  Refuge{' '}
                  {lot.refugeAcres === undefined ||
                  lot.refugeTotalAcres === undefined
                    ? 'Not published'
                    : `${lot.refugeAcres} of ${lot.refugeTotalAcres} ac (${lot.refugeRequiredPct * 100}% required) - ${lot.refugeMet === true ? 'met' : 'short'}`}
                </span>
                <span>
                  Licence {lot.traitLicensed ? 'licensed' : 'saved seed'}
                </span>
                {lot.cleanoutHoursLogged === undefined ||
                lot.cleanoutHoursRequired === undefined ? null : (
                  <span>
                    Cleanout {lot.cleanoutHoursLogged} of{' '}
                    {lot.cleanoutHoursRequired} h
                  </span>
                )}
              </div>
              {failed.length === 0 ? null : (
                <p className="text-xs text-destructive">
                  Breach: {failed.join(', ')}. Consequence: Not published - the
                  settlement grades the lot.
                </p>
              )}
              {lot.savedSeed ? (
                <div className="space-y-1 rounded bg-destructive/10 p-1.5 text-xs">
                  <p>
                    Saved trait seed: planting is refused and the{' '}
                    {money(lot.fineCents)} fine posts once at relicense.
                  </p>
                  <p className={MUTED}>
                    {lot.licensingReceipt === undefined
                      ? 'A licensing receipt from a seed purchase is required first.'
                      : `Licensing receipt on file: ${lot.licensingReceipt}`}
                  </p>
                  {relicense === undefined ? (
                    <p className={MUTED}>
                      The relicense tool is not available in this phase.
                    </p>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!relicense.available}
                        title={
                          relicense.available
                            ? undefined
                            : (relicense.reason ?? relicense.description)
                        }
                        onClick={() =>
                          onOpenAction(relicense.id, { seedLotId: lot.lotId })
                        }
                      >
                        Relicense · {money(lot.fineCents)}
                      </Button>
                      {relicense.available || relicense.reason === undefined ? null : (
                        <p className={MUTED}>{relicense.reason}</p>
                      )}
                    </>
                  )}
                </div>
              ) : null}
              <div className="flex flex-wrap gap-1.5">
                {isolation === undefined || lot.fieldId === undefined ? null : (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!isolation.available}
                      title={
                        isolation.available
                          ? undefined
                          : (isolation.reason ?? isolation.description)
                      }
                      onClick={() =>
                        onOpenAction(isolation.id, { fieldId: lot.fieldId })
                      }
                    >
                      File isolation evidence
                    </Button>
                    {isolation.available || isolation.reason === undefined ? null : (
                      <p className={MUTED}>{isolation.reason}</p>
                    )}
                  </>
                )}
                {sell === undefined ? null : (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!sell.available}
                      title={
                        sell.available
                          ? undefined
                          : (sell.reason ?? sell.description)
                      }
                      onClick={() =>
                        onOpenAction(sell.id, {
                          lot_id: lot.lotId,
                          ...(ticket === undefined
                            ? {}
                            : { contract_id: ticket.contractId }),
                        })
                      }
                    >
                      Sell lot
                      {ticket === undefined ? '' : ` · ${ticket.contractId}`}
                    </Button>
                    {sell.available || sell.reason === undefined ? null : (
                      <p className={MUTED}>{sell.reason}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {seed.lots.length === 0 ? null : (
        <div className="mt-2 rounded border p-2 text-[11px]">
          <h5 className="font-medium">Refuge advisory</h5>
          <p className={MUTED}>
            Trait seed must plant a refuge of{' '}
            {(() => {
              const required = seed.lots.find(
                (lot) => lot.refugeRequiredPct > 0,
              )?.refugeRequiredPct;
              return required === undefined
                ? 'the required share'
                : `${Math.round(required * 100)}% of the field`;
            })()}
            .{' '}
            {(() => {
              const short = seed.lots.filter(
                (lot) => lot.refugeMet === false,
              ).length;
              return short === 0
                ? 'No lot is short today.'
                : `${short} lot${short === 1 ? '' : 's'} short - a short refuge is a breach and the lot may be refused at settlement.`;
            })()}
          </p>
          <p className={MUTED}>
            Opportunity credit for the refuge: not published by the engine.
          </p>
        </div>
      )}
      {seed.tickets.length === 0 ? null : (
        <div className="mt-2 space-y-1.5">
          <h5 className="text-[11px] font-medium">Seed ticket</h5>
          {seed.tickets.map((ticket) => (
            <div
              key={ticket.contractId}
              className="space-y-0.5 rounded border p-2 text-xs"
            >
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-medium" title={ticket.contractId}>
                  {ticket.programmeId}
                </span>
                <Badge variant="outline">estimate</Badge>
                {ticket.deliveryDay === undefined ? null : (
                  <span className="tabular-nums">
                    window day {ticket.deliveryDay}
                    {ticket.deliveryYearIndex === undefined
                      ? ''
                      : `, year ${ticket.deliveryYearIndex}`}
                    {ticket.deliverySlot === undefined
                      ? ''
                      : ` · slot ${ticket.deliverySlot}`}
                  </span>
                )}
              </div>
              <p className={`tabular-nums ${MUTED}`}>
                {ticket.committedQuantity === undefined
                  ? 'Committed quantity not published'
                  : `Committed ${ticket.committedQuantity} ${ticket.unit}`}
                {seed.purityBreaches > 0
                  ? ' · Premium void while a purity breach is on file'
                  : ` · Premium ${money(ticket.premiumCentsPerBu)}/${ticket.unit} over the grain bid`}
                {ticket.shortfallPenaltyCentsPerUnit === undefined
                  ? ''
                  : ` · shortfall ${money(ticket.shortfallPenaltyCentsPerUnit)}/${ticket.unit}`}
                {` · ${ticket.settledLots} lot${ticket.settledLots === 1 ? '' : 's'} settled`}
              </p>
              <p className={`text-[10px] ${MUTED}`}>
                Settles through the specialty path via {ticket.enablingTool} -{' '}
                {seed.purityBreaches > 0
                  ? 'a purity breach voids the premium line until it clears.'
                  : 'the net is priced at delivery, so the premium line stays an estimate until the receipt posts.'}
              </p>
            </div>
          ))}
        </div>
      )}
      <div className={`mt-2 space-y-0.5 text-[11px] ${MUTED}`}>
        {seed.unpublished.map((row) => (
          <p key={row.field}>
            <span className="font-medium">{row.field}:</span> Not published -{' '}
            {row.reason}
          </p>
        ))}
      </div>
    </section>
  );
}
