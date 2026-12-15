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
 * Cow farmer (dairy / beef cattle only) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card on the farmstead map; a Herd
 * screen with Home, Dairy, Breeding, Feed, Health, Manure, Sell and History
 * tabs; a tank card, a calving-pen card and a manure gauge; suggestion cards,
 * journal lines, inbox results and the daily chore list.
 */
const prompt = loadPrompt('scenario-prompts/02-cow-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Tank temperature, SCC and cooler service are visible before milk can be dumped.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Animals desk shows no tank card with milk temperature, SCC or cooler service state',
    );
    await expect(office.getByText(/tank temperature/i)).toBeVisible();
    await expect(office.getByText(/SCC/i)).toBeVisible();
  });

  test('Dry-off shows the lactation curve and the expected production change before it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the dairy dry-off flow is only reachable inside a herd page, and no lactation curve or production change is shown before confirming',
    );
    await expect(office.getByText(/lactation curve/i)).toBeVisible();
  });

  test('Calving shows colostrum timing and dystocia risk before assistance is needed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no calving-pen card with colostrum timing or a dystocia-risk read before assistance',
    );
    await expect(office.getByText(/colostrum/i)).toBeVisible();
    await expect(office.getByText(/dystocia/i)).toBeVisible();
  });

  test('A treatment withdrawal blocks both milk and meat sale and states the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no withdrawal chip or blocked-sale card is rendered on the Animals desk, and no days remaining are stated',
    );
    await expect(office.getByText(/withdrawal/i)).toBeVisible();
    await expect(office.getByText(/days remaining/i)).toBeVisible();
  });

  test('Manure shows N/P/K units, storage level, setbacks and the winter ban before application.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Manure desk shows no nutrient units, storage level, setback or winter-ban warning',
    );
    await expect(office.getByText(/N\/P\/K|nitrogen/i).first()).toBeVisible();
    await expect(office.getByText(/winter/i).first()).toBeVisible();
  });

  test('Every outlet - milk, cull cow, calf, auction, carcass - shows the same sale gate and the same reason when refused.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no shared sale gate across milk, cull, calf, auction and carcass outlets',
    );
    await expect(office.getByText(/sale gate/i)).toBeVisible();
  });

  test('The recap separates settled cash from estimated herd value, and says "not available" for any margin the engine does not publish.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no season recap separating settled cash from an estimated herd value, and no "not available" state',
    );
    await expect(office.getByText(/settled cash/i)).toBeVisible();
    await expect(office.getByText(/not available/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the herd surface; pen, cow and outlet choices are pickers labelled by stage, condition and buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the herd surface does not label pen, cow and outlet choices by stage, condition and buyer',
    );
    await expect(office.getByText(/stage/i).first()).toBeVisible();
  });

  test('Every number (kg fed, milk kg, SCC, tank C, treatment days, manure tonnes) is bounded, unit-labelled and defaulted where safe; estimates are marked and a missing reading says "not published", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the desk does not publish bounded, unit-labelled herd numbers with "not published" for a missing reading',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test('The milk or cull sale dialog shows components, SCC deduction, base quote and net - with each line\'s source - before confirm, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no milk or cull sale dialog shows components, an SCC deduction, the base quote and net with sources, and no in-dialog receipt exists',
    );
    await expect(office.getByText(/SCC deduction/i)).toBeVisible();
  });

  test('With the Sell dialog open: axe is clean for serious/critical violations, keyboard focus is trapped then returned, and 360 px shows no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Sell dialog on the herd screen; only the desk hub exists',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('region', { name: 'Sell' })).toBeVisible();
  });

  test('A test names the tank dump path and the withdrawal block: warm milk and treated cows are refused with a reason and the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the desk names neither the tank dump path nor the withdrawal block, and offers no next action for either',
    );
    await expect(office.getByText(/dump/i)).toBeVisible();
    await expect(office.getByText(/withdrawal/i)).toBeVisible();
  });
});
