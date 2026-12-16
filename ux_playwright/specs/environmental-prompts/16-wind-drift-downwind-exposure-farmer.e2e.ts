import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Wind-drift downwind exposure farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Spray desk and the field card's wind
 * block - a wind compass with mph and direction, the setback ring over the
 * neighbour map, a deposition bar split into target and off-target, the
 * neighbour exposure card, the complaint inbox and the standing ledger. The
 * spray preview dialog is the centre of the experience.
 *
 * Analysis (Partially supported): Partially supported. A spray-stop drift code
 * with risk and tolerance reaches the Field desk, apiary drift geometry and
 * neighbour standing are shown, and a complaint event exists, but there is no
 * wind compass, setback ring, deposition split, spray-preview deal or
 * complaint inbox that ties a complaint to its cause.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/wind-drift-downwind-exposure-farmer):
 * overall Partial; 7 stages (orientation disagrees with settlement, setback scales
 * but thresholds disagree, deposition continuous but direction-conflicted with a
 * distance floor, booking decision continuous but not one authority, neighbour
 * exposure directional but inconsistent, standing mutation real with opt-in
 * feedback, profit not demonstrated); findings 3 high, 4 medium, 4 low.
 */
const prompt = loadPrompt('environmental-prompts/16-wind-drift-downwind-exposure-farmer.md');

/** The Field desk of the Farm office. */
async function fieldDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Wind speed in mph and direction are visible before a spray is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The spray-stop line is the one wind-derived read that reaches the desk.
    await expect(office.getByText(/Spray: /).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Weather strip omits wind entirely even though the projection carries windMs and windDirectionDeg, and the desk never shows a direction or a speed in mph; the forecast has a point direction but no direction band (WD-08), the same degree value is read as "toward" by one leg and "from" by another (WD-01), and the observation geometry readout disagrees with settlement (WD-05)',
    );
    await expect(office.getByText(/from (N|S|E|W|NE|NW|SE|SW), \d+ mph/i).first()).toBeVisible();
  });

  test('The setback ring scales with wind and follows direction on the map.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the farm board has no weather overlay and no neighbour geometry, so there is no setback ring to scale or swing with the wind; the setback formula is real (base + max(0, windMs - 5) * 6) but its pivot is 5 m/s while the drift minimum is 5 mph (WD-10), and the readout hardcodes a 30 m buffer (WD-05)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/setback \d+ m/i).first()).toBeVisible();
  });

  test('The spray preview splits target and off-target deposition and labels it as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Spray: /).first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine computes deposition but no projection or UI splits it into on-target and off-target, and no estimate label exists; the deposition leg and the complaint leg peak 180 degrees apart (WD-01), and at settlement the distance decay never falls below 0.5 (WD-03)',
    );
    await expect(office.getByText(/on-target/i).first()).toBeVisible();
    await expect(office.getByText(/off-target/i).first()).toBeVisible();
  });

  test("Neighbour exposure and complaint risk are shown before spraying, and a complaint's standing delta is shown after.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: neighbour standing is a table of scores and bands with no bearing, distance, exposure band or complaint risk, and a complaint is a count with no standing delta; a drift complaint really does debit 6-9 standing points, but the two drift tolerances (0.35 at booking, 0.25 in the advisory tool) contradict each other (WD-04) and feedback into spray pricing is opt-in (WD-07)',
    );
    await expect(office.getByText(/complaint risk/i).first()).toBeVisible();
    await expect(office.getByText(/-\d+ standing|standing -\d+/i).first()).toBeVisible();
  });

  test('Holding a spray is presented as a legitimate choice with its own cost.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the action catalog offers the spray but no hold verb, so there is no legitimate choice with its own cost; once an order is active, rising wind or a shift toward a neighbour never pauses it (WD-06).',
    );
    await expect(page.getByRole('button', { name: /^Hold/ })).toBeVisible();
    await expect(page.getByText(/next calm window/i)).toBeVisible();
  });

  test('A spray ends in an in-dialog receipt with the settled target and off-target split, any complaint and the standing delta, and "Spray another field".', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the receipt stage exists, but it reports neither a settled split, nor a complaint, nor a standing delta, and offers no "Spray another field"; booking reads regional weather while settlement uses field weather, so the receipt cannot reconcile the decision it was shown (WD-02)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Spray another field/)).toBeVisible();
  });

  test("The preview shows the wind reading's age and the deal (setback, split, complaint risk, standing) before Confirm is live, with field and product as pickers.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Spray: /).first()).toBeVisible();
    test.fail(
      true,
      'gap: the spray preview never repeats the drift decision, the wind snapshot or its age, and shows no per-neighbour setback, split, complaint risk or standing deal; the tolerance behind the decision is not even single-valued (WD-04) and the readout uses a different geometry from settlement (WD-05)',
    );
    await expect(office.getByText(/read \d+ min ago/i).first()).toBeVisible();
  });

  test('A stale wind reading is visibly aged and Confirm names the reading it will use.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the wind reading is a single daily settled value - it has no age shown anywhere, and Confirm never names the reading it uses; even the forecast direction is a point with no uncertainty band (WD-08).',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/wind reading .* old/i).first()).toBeVisible();
  });

  test('A missing deposition figure reads "unavailable" with its reason, never 0% off-target.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The spray line is honest about the work-window state it does carry.
    await expect(office.getByText(/Spray: /).first()).toBeVisible();
    test.fail(
      true,
      'gap: no deposition figure is shown at all, so a missing one cannot read "unavailable" with its reason; the settlement deposition is a real continuous value, but its distance term floors at 0.5 (WD-03).',
    );
    await expect(office.getByText(/deposition unavailable/i).first()).toBeVisible();
  });

  test('The preview at 360 px has no horizontal overflow, is axe serious/critical clean, and Escape closes it with focus restored to the field card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('region', { name: /Field environment for/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no drift preview dialog with a wind deal to reflow, axe-check or Escape back to the field card.',
    );
    await office.getByRole('button', { name: 'Close' }).click();
    const spray = await openAction(page, 'spray');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(spray).toBeHidden();
    await expect(
      page.getByRole('region', { name: /Field environment for/ }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: the receipt reconciles the preview estimate with the settled deposition.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Spray: /).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no deposition preview and no receipt to reconcile it with the settled value; the preview and the settlement would not even use the same weather object (WD-02) or the same distance curve (WD-03).',
    );
    await expect(office.getByText(/settled deposition/i).first()).toBeVisible();
  });
});
