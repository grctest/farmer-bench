import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Graze rest parasite load farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk paddock card, the Rotation
 * map, the Health board with drench and withdrawal, Worm event cards, and the
 * season recap.
 *
 * Analysis (Partially supported): Partially supported - paddock parasite load
 * is a real persisted value that rises while grazing, decays toward a floor
 * while resting, and measurably cuts intake and health, and the Pasture board
 * already shows the band, days-to-clean, rest progress and rotation verdict;
 * but the numeric load, the floor, days grazed, a trend, the health effect, a
 * drench preview and a strategy recap have no player-facing surface.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer):
 * verdict PASS WITH FINDINGS; findings 1 high, 3 medium, 3 low - GRL-01 the
 * nightly rest pass never decays the load, GRL-02 gain uses planned days,
 * GRL-03 no days-grazed readout, GRL-04 FEC and drench are disconnected from
 * the load that harms the herd; GRL-05..GRL-07 are low.
 */
const prompt = loadPrompt('environmental-prompts/76-graze-rest-parasite-load-farmer.md');

const NO_PASTURE =
  'No pasture on the farm yet. Lease grazing acres, then assign them to a field so the herd has something to rotate through.';

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The paddock card shows load, days grazed and days rested before allocation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
    await expect(office.getByText(NO_PASTURE)).toBeVisible();
    test.fail(
      true,
      'gap: the pasture board shows a parasite band word and days to clean with rest days, but no numeric load and no days grazed - the load number is published and never rendered; GRL-03: no graze-day counter exists on the paddock state, and GRL-02: the gain is computed from planned days, not realized intake or head',
    );
    await expect(office.getByText(/parasite load/i)).toBeVisible();
  });

  test('Grazing raises the load and rest lowers it toward a visible floor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no load trend or floor line is drawn - the board shows only a band word and a days-to-clean figure, and the 0.01 floor is never written; GRL-01: the nightly rest pass never applies the decay, so the promised floor is unreachable and daysToClean is wrong after the first week',
    );
    await expect(office.getByText(/floor 0\.01/i)).toBeVisible();
  });

  test('The card states honestly whether the load currently affects herd health.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no worm event card and no statement of whether the load has a priced health effect - the intake factor and health penalty are engine-only; the load does reach intake, health, mortality and value (stage 4), but GRL-05 misroutes the realized-loss notice to a predation tool',
    );
    await expect(office.getByText(/no priced effect/i)).toBeVisible();
  });

  test('A drench shows efficacy, cost and withdrawal, and a sale inside withdrawal is blocked with the countdown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    // The sale gate is a real ordered list of checks on the Sell tab.
    await expect(
      office.getByText('Treatment withdrawal').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: withdrawal is surfaced as a clock and a sale gate, but a drench shows no efficacy and no product-level withdrawal preview, and the blocked sale does not name the product with days remaining; GRL-04: the FEC draw is independent of the paddock load, and GRL-06: a drench does not reduce pasture load',
    );
    await expect(office.getByText(/withdrawal remain/i).first()).toBeVisible();
  });

  test('The recap compares heavy grazing with rest plus drench.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no parasite panel comparing heavy grazing with rest plus drench - its Pasture line is acres, paddocks and stocking only; GRL-07: no paired heavy-graze vs rest+drench lens exists, and GRL-01 means the rest arm could not be compared fairly',
    );
    await expect(recap.getByText(/rest plus drench/i)).toBeVisible();
  });

  test('Every move, rest and drench ends in a receipt with the settled load, any cost posted and the withdrawal end day; "Do another" keeps the herd or paddock selected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(NO_PASTURE)).toBeVisible();
    test.fail(
      true,
      'gap: no move, rest or drench receipt shows a settled load and withdrawal end day, and nothing keeps the herd or paddock selected for another pass',
    );
    await expect(office.getByText(/Do another/)).toBeVisible();
  });

  test('The drench dialog shows cash before and after, efficacy and the first sale date it clears, with the deal readable before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(NO_PASTURE)).toBeVisible();
    test.fail(
      true,
      'gap: no drench dialog exists on the desk with cash before/after, efficacy or a first-sale-date preview - the Guided form asks for a session id and product only; GRL-04: efficacy is driven by a FEC draw that never reads the load',
    );
    await expect(office.getByText(/first sale date/i)).toBeVisible();
  });

  test('Herd, paddock and product are pickers with readable labels, no raw id is typed, and rest days are a bounded, unit-labelled stepper defaulted to the days to the floor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pasture', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the pasture board prints raw paddock and herd ids and has a rest readout, not a bounded rest-days stepper defaulted to the days to the floor; no product picker exists; GRL-03: the days-to-floor default cannot be honest while graze days are unrecorded',
    );
    await expect(office.getByText(/days to the floor/i)).toBeVisible();
  });

  test('A herd under withdrawal is a disabled option with its days remaining written out, never a silently missing choice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no drench herd picker, so a herd in withdrawal cannot appear as a disabled option with its days written out; GRL-04: the drench decision is not tied to the load that harms the herd',
    );
    await expect(
      office.getByRole('option', { name: /withdrawal/i }),
    ).toBeVisible();
  });

  test('The Animals desk at 360 px has no horizontal overflow, the drench dialog is axe serious/critical clean, and Escape closes it back to the paddock card with focus returned.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no drench dialog or paddock card to return focus to - the desk has no paddocks at all on a starter farm',
    );
    await expect(
      page.getByRole('dialog', { name: /drench/i }),
    ).toBeVisible();
  });
});
