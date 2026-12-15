import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Flower culls, compost and waste - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Cull & Compost" card on the farmstead
 * map, a Cull Tray screen after each harvest, and journal entries when a waste
 * duty is charged.
 */
const prompt = loadPrompt('sales-prompts/60-flower-cull-compost-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can route cull flowers to compost or waste without reading JSON or a tool name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the cull tray states compost is not open to flower cull (windrows take manure feedstock); only a cull buyer or paid disposal is offered',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Cull tray/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^compost$/i }),
    ).toBeVisible();
  });

  test('No sale tool offers cash for a cull flower lot, and an attempted sale is visibly refused.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: cull lots are explicitly sellable to the cull buyer, and no attempt is refused with "Market buyers won\'t take it"',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/market buyers won't take it/i)).toBeVisible();
  });

  test('Unsound flowers cannot be donated, and the block explains why.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the flower bench has no donation path or donation block explaining that cull and unsound flowers cannot be donated',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cannot be donated/i)).toBeVisible();
  });

  test('Compost feedstock is debited from the cull lot and finished compost is bounded and visible.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no compost windrow receives flower cull feedstock, so there is no feedstock debit or bounded finished-compost figure',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/windrow/i).first()).toBeVisible();
    await expect(office.getByText(/tonnes/i).first()).toBeVisible();
  });

  test('An unmanaged cull lot shows its pending waste cost before it is charged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the cull row shows only the last disposal cost, not a pending waste duty with its due day',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/pending/i).first()).toBeVisible();
    await expect(office.getByText(/due day/i).first()).toBeVisible();
  });

  test('Disposal and donation results appear in the journal/inbox and can be inspected.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no donation result, and the cull tray has no link into the journal/inbox receipt',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('link', { name: /journal|inbox/i })).toBeVisible();
  });

  test('A failed route or blocked donation leaves cash, inventory and standing unchanged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a refused cull route returns an engine code with no unchanged-state statement or standing note',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/nothing changed/i)).toBeVisible();
  });

  test('No lot id, windrow id or tool name appears on the Cull Tray, donation dialog or waste ledger; lots and windrows are picked from named lists.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the cull tray prints the lot id ("Sale gate · <lotId>") and product ids, and no windrow picker exists',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The disposal cost and the composting alternative are shown on the route control before it is pressed, and the duty amount with its due day.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: route buttons do not name their consequence ("Dispose - $18") and there is no duty amount with a due day',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/dispose - \$/i),
    ).toBeVisible();
    await expect(office.getByText(/duty .*due day/i)).toBeVisible();
  });

  test('A disabled donation row carries its reason in visible text, and a pending duty is labelled rather than shown as zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no donation row and no pending-duty line; nothing is labelled "not yet charged"',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not yet charged/i)).toBeVisible();
  });

  test('Routing ends in an in-dialog receipt that reconciles to the windrow card and the waste ledger, with "Route another lot".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: routing has no in-dialog receipt, no windrow/ledger reconciliation and no Route another lot action',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /route another lot/i }),
    ).toBeVisible();
  });

  test('The tray-to-route flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no route dialog to keyboard through; the cull tray only offers inline action buttons',
    );
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /route another lot/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
