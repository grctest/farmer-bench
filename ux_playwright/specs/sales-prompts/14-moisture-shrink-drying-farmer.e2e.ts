import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Moisture, shrink and drying - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Moisture card on the lot and bin, the
 * Harvest banner's moisture read, a "dry or sell?" suggestion and the Dryer
 * workspace.
 *
 * Analysis (Partially supported): moisture is published on every lot and bin
 * and the engine already computes shrink bushels, dry bushels, fuel, cost and
 * a per-crop drying plan, but the dashboard surfaces a bare percentage and a
 * generic dry form: there is no dry-or-sell comparison, no dryer queue or
 * spoilage clock, no before/after grade estimate, and the drying receipt hides
 * the shrink and dry-bushel numbers it receives.
 *
 * Results (prompt_results/agent-sales-readiness-v2/14-moisture-shrink-drying-farmer):
 * Ready with defects; findings 1 high, 4 medium, 4 low - settle_elevator charges
 * a hard-coded 8 c/bu/point against the catalog midpoint (F-14-03), the
 * moisture-discount helper has no settlement caller (F-14-01), drydownMoisture
 * is a preview-only model (F-14-02), buyer ranking omits scale shrink (F-14-04)
 * and the observation has no pre-sale shrink/drying terms (F-14-05).
 */
const prompt = loadPrompt('sales-prompts/14-moisture-shrink-drying-farmer.md');

/** The farm office with the Storage desk open. */
async function storageDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Expand the first storage structure's detail inside the Storage desk. */
async function structureDetail(page: Page): Promise<Locator> {
  const office = await storageDesk(page);
  await office
    .getByRole('button', { name: /Inspect structure/ })
    .first()
    .click();
  return office;
}

/** Open the catalog's drying form through the office tool index. */
async function dryForm(page: Page): Promise<Locator> {
  const office = await storageDesk(page);
  await office.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index
    .getByRole('textbox', { name: 'Search tools' })
    .fill('Dry stored grain');
  await index.getByRole('button', { name: /Dry stored grain/ }).first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

/**
 * Ask the engine to estimate drying 1,000 bu of corn from 20% to the crop's
 * safe band, the same math dry_batch charges (stage 4).
 */
async function dryingEstimate(
  page: Page,
  sessionId: string,
): Promise<Record<string, unknown>> {
  const estimate = await submitTurn(page.request, sessionId, [
    {
      name: 'manage_storage',
      args: {
        action: 'estimate',
        cropId: 'corn',
        bushels: 1000,
        moisturePct: 20,
      },
    },
  ]);
  expect(
    estimate.results[0]?.code,
    '20% corn is honestly flagged unsafe for storage',
  ).toBe('UNSAFE_STORAGE');
  return detailsOf(estimate);
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The wet-versus-dry comparison shows every cost and the break-even moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The only comparison offered is futures carry, and it says so honestly.
    await expect(
      office.getByRole('heading', { name: 'Store or sell?' }),
    ).toBeVisible();
    await expect(
      office.getByText(
        /Not included: storage cost, basis, elevator fees, shrink, interest\./,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the one comparison is futures carry, which explicitly excludes storage cost, shrink and fees - there is no wet-versus-dry card with both route nets and no break-even moisture line; F-14-05 leaves shrink bushels and drying fee out of the observation, so the wet route cannot even be sized pre-sale',
    );
    await expect(office.getByText(/break-even moisture/i)).toBeVisible();
  });

  test('The settlement ticket separates shrink bushels, drying fees and net.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await structureDetail(page);
    await expect(
      office.getByRole('region', { name: /Structure detail for/ }),
    ).toBeVisible();
    // Engine authority (stage 4, stage 7): the estimate conserves dry matter
    // and prices the catalog midpoint. Corn's safe band starts at 13%, so
    // 1,000 bu at 20% becomes about 920 bu, 80 bu of shrink, at 6 c/bu.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const estimate = await dryingEstimate(page, sessionId);
      expect(
        estimate['targetMoisturePct'],
        'the target defaults into the crop safe band',
      ).toBe(13);
      expect(
        estimate['targetMoistureSource'],
        'the target is the profile minimum, not a flat display default',
      ).toBe('user_supplied_provisional_profile_minimum');
      expect(
        Math.round(Number(estimate['driedBushels'])),
        'the dry bushels conserve dry matter (1000 x 80/87)',
      ).toBe(920);
      expect(
        Math.round(Number(estimate['shrinkBushels'])),
        'the shrink is the wet-minus-dry bushels',
      ).toBe(80);
      expect(
        estimate['dryingCostCents'],
        'the fee is 1,000 bu x the 6 c midpoint',
      ).toBe(6000);
      expect(
        estimate['dryingHours'],
        'the batch is capacity-bound at 500 bu/h',
      ).toBe(2);
      expect(
        estimate['fuelGallons'],
        'the estimate prices 7 points of dryer fuel',
      ).toBe(140);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the settlement preview carries Shrink and Drying labels but the desk receipt merges them into one Discount row - no lot preview or receipt splits shrink bushels, drying fees and net; F-14-03 also makes settle_elevator charge 8 c/bu/point while the estimate above uses the catalog midpoint',
    );
    await expect(office.getByText(/shrink bushels/i)).toBeVisible();
  });

  test('A wet lot shows a spoilage clock and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await structureDetail(page);
    // Held days and heating-risk flags are published, but not as a clock.
    await expect(
      office.getByRole('region', { name: /Structure detail for/ }),
    ).toContainText(/held \d+ d|No lots stored in this structure\./);
    test.fail(
      true,
      'gap: a wet lot publishes wet-holding hours and heating flags, but no spoilage clock, no days-to-risk sentence and no costed sell-now or dry-now action are shown',
    );
    await expect(office.getByText(/spoilage/i)).toBeVisible();
  });

  test('The moisture number shown on the lot matches the one used in the sale preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: with no stored grain lot, no lot-card moisture and no sale-preview moisture exist to compare; the guarantee that both read one engine value is not stated anywhere on screen; F-14-01 also leaves the shown moisture discount preview-only, not the cash formula',
    );
    await expect(office.getByText(/same moisture/i)).toBeVisible();
  });

  test('The same seed produces the same moisture, dryer capacity and settlement.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        crops: context['crops'],
      });
    };
    const first = await createSession(page.request, {
      seed: 'ux-moisture-shrink',
    });
    const second = await createSession(page.request, {
      seed: 'ux-moisture-shrink',
    });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same moisture and dryer state',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test("The dry-or-sell comparison states both nets with their assumptions labelled as estimates before Review, and the receipt repeats the ticket's shrink and drying lines.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await dryForm(page);
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the dry form previews no dry-or-sell nets, no assumptions and no estimate labels, and the generic receipt keeps at most four cents lines instead of the shrink and drying lines the engine returns',
    );
    await expect(office.getByText(/dry or sell/i)).toBeVisible();
    await expect(office.getByText(/\(estimate\)/i).first()).toBeVisible();
  });

  test('Moisture is shown in % with the safe and market bands, bushels and °C carry units, the target defaults into the safe band, and every stepper is bounded.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await dryForm(page);
    const target = action.getByRole('spinbutton', { name: 'Target moisture' });
    // The stepper is real and bounded, and its unit is written out.
    await expect(target).toHaveValue('15');
    await expect(target).toHaveAttribute('min', '8');
    await expect(target).toHaveAttribute('max', '25');
    await expect(target).toHaveAttribute('step', '0.5');
    await expect(action.getByText('Number · 8 to 25 · %')).toBeVisible();
    test.fail(
      true,
      "gap: the target is a flat 15 on a fixed 8-25 display range, not the crop's safe-storage band, and no safe or market band, queue position or ETA is shown beside it",
    );
    await expect(
      action.getByText(/safe .*band|market band/i).first(),
    ).toBeVisible();
  });

  test('A lot with no moisture test reads "not tested", never 0%, and offers the test beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await structureDetail(page);
    await expect(
      office.getByRole('region', { name: /Structure detail for/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a lot with a null moisture prints as "—" and there is no moisture-test action in the catalog, so nothing reads "not tested" and no test is offered beside it',
    );
    await expect(office.getByText(/not tested/i)).toBeVisible();
  });

  test('At 360 px the comparison stacks to one column with no horizontal overflow, steppers are 44 px, and axe is clean with the drying dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await structureDetail(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that the moisture on the lot card equals the moisture used in the sale preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no lot card and no sale preview reachable together, so the equality cannot be asserted; the storage passport and the sale estimate read separate projections with no shared-value test',
    );
    await expect(
      office.getByText(/moisture used in the sale preview/i),
    ).toBeVisible();
  });
});
