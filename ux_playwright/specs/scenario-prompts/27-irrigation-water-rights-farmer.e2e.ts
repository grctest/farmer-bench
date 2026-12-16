import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Irrigation and water-rights farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Water desk with Rights, Schedule,
 * Precision, Frost & Winter and Season tabs; a field water card; suggestion
 * cards ("Soil water is below the stage target - a 20 mm pass fits your
 * right"); journal lines and inbox notices.
 *
 * Analysis (Partially supported): the Water desk is a deep, honest water
 * readout (rights, sources, capacity, drought, pivot, frost and winterisation,
 * zone factors, sensors, energy) and the irrigation pass wizard previews an
 * estimate and repeats a settled receipt, but the desk is a stack of cards
 * rather than the five tabs, and variable-rate zones, paired fertigation,
 * frost arming, sensor advice and a charged-versus-delivered split have no
 * player surface.
 *
 * Results (prompt_results/agent-readiness-v6/irrigation-water-rights-farmer):
 * partially functional; findings 1 high, 0 medium, 0 low - VRI settles
 * per-zone delivered depth (factor 0.5..1.5) into the soil while the permit
 * charge and pumping energy use the nominal whole-field depth, so low
 * multipliers waste paid water and high multipliers deliver uncharged water
 * (F27-01). Verified: the right purchase price is engine-computed with caller
 * acres echoed, completion clamps to right and well capacity with a disclosed
 * clamp, the energy ledger is engine-owned, a repeated completion cannot
 * double-count, frost arms resolve at Night from actual temperature, and
 * winterisation is due day 280 at 6,000 c.
 */
const prompt = loadPrompt('scenario-prompts/27-irrigation-water-rights-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Water status shows rights, wells, annual use, drought-adjusted flow, stage, frost outlook and energy before a pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk already carries every one of these reads, and the pass wizard
    // publishes the stage window before a pass is confirmed.
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    await expect(office.getByText('Capacity').first()).toBeVisible();
    await expect(office.getByText('Sources').first()).toBeVisible();
    await expect(office.getByText('Water rights').first()).toBeVisible();
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    await expect(office.getByText('Energy & export').first()).toBeVisible();
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(office.getByText('Stage window', { exact: true })).toBeVisible();
  });

  test('A right purchase previews the price, annual cap, drought-adjusted flow and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The rights readout is real: remaining ML, limit, curtailment and tariff.
    await expect(office.getByText('Water rights').first()).toBeVisible();
    test.fail(
      true,
      'gap: buy_water_right is only a prefill when an action happens to be offered - there is no purchase preview joining the price breakdown, annual cap, drought-adjusted flow and NAV effect',
    );
    await expect(office.getByText(/drought-adjusted flow/i)).toBeVisible();
    await expect(office.getByText(/NAV/i).first()).toBeVisible();
  });

  test('A pass preview shows charged millimetres and delivered millimetres per zone separately.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    // The preview does publish an estimate of depth, energy and cost.
    await expect(office.getByText('Estimate energy')).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows one estimated depth with litres, energy and cost - charged millimetres and delivered millimetres per zone are never shown as two figures with the difference explained; results stage 4 verifies the mismatch behind the missing pair: soil receives the acreage-weighted zone effectiveMm = appliedMm x factor, while usedMl and pumping energy are computed from appliedMm over the whole field (F27-01), so equal zones at 0.5 waste half the paid water and equal zones at 1.5 deliver 1.5x for a 1x charge',
    );
    await expect(
      office.getByText(/charged millimetres|charged mm/i),
    ).toBeVisible();
    await expect(office.getByText(/delivered/i).first()).toBeVisible();
    await expect(office.getByText(/0\.5|1\.5/).first()).toBeVisible();
  });

  test('A pump failure leaves a partial-pass receipt that cannot be double-counted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: a pump failure is a Night event and the settled receipt has no partial marker, no remaining-right line and no double-count guard; results stage 3 verifies each completion appends one IR-<order.id> event and the work order is terminal, so the engine keeps a single record per pass, but no partial marker is projected',
    );
    await expect(office.getByText(/partial pass/i)).toBeVisible();
  });

  test('Sensor advice appears as a noisy range with its date, never as hidden moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk already refuses to present sensor advice as truth.
    await expect(
      office.getByText(
        'Sensor advice is an estimate, not truth; walk the field before a large pass.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sensor card shows a confidence gauge and a last-read day at most - schedule_irrigation already produces an advised mm range with its observed day, but it is not projected or rendered as advice',
    );
    await expect(office.getByText(/noisy range/i)).toBeVisible();
  });

  test('Fertigation rolls back both legs when one cannot be booked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: schedule_fertigation is not in the frontend catalog - there is no paired order on the desk, so the both-or-neither rollback can neither happen nor be seen; results stage 4 verifies the tool creates both orders through the shared creators and commits neither when the fertilizer leg is refused for inventory or cash',
    );
    await expect(office.getByText(/rolled back/i)).toBeVisible();
    await expect(office.getByText(/both|fertilizer leg/i).first()).toBeVisible();
  });

  test('Frost protection shows the freeze forecast, the armed state and the actual Night outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the frost card shows forecast temperatures and winterisation rows at most - arming is buried inside manage_water_ops, and no actual Night outcome is shown after a frost-protection run',
    );
    await expect(office.getByText(/armed state/i)).toBeVisible();
  });

  test('Winterisation has a deadline, and a burst pipe has a costed repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The deadline and checklist are already published.
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    await expect(office.getByText(/winteris/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the frost card reports the deadline and an estimate when a burst exists, but on the opening farm no burst repair action is offered and no costed repair can be posted',
    );
    await expect(office.getByText(/costed repair/i)).toBeVisible();
  });

  test('The season reconciles rights, pumping energy, service, frost protection, winterisation and the yield effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no season view reconciling rights, pumping energy, service, frost protection, winterisation and the yield effect - only the energy card exists',
    );
    await expect(office.getByText(/season view/i)).toBeVisible();
  });

  test('No raw well, right or tool id is shown on the Water desk; ids live only in the rights card disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the rights card and records print raw ids in monospace, with no disclosure or hover title holding them back',
    );
    await plainLanguage(page);
    await expect(office.getByText(/rights card disclosure/i)).toBeVisible();
  });

  test('Millimetres, zone multipliers and winterisation dates are bounded, unit-labelled and defaulted where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    // The pass depth is real, bounded and defaulted.
    const depth = office.getByRole('spinbutton', {
      name: 'Irrigation depth in millimetres',
    });
    await expect(depth).toBeVisible();
    await expect(depth).toHaveAttribute('min', '0');
    await expect(depth).toHaveAttribute('max', '100');
    await expect(depth).not.toHaveValue('');
    test.fail(
      true,
      'gap: the pass depth is bounded and defaulted, but there is no per-zone multiplier control and no winterisation date control to bound, label or default',
    );
    await expect(office.getByLabel(/zone multiplier/i)).toBeVisible();
  });

  test('The pass dialog shows remaining right and charged versus delivered figures, and ends on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    // The preview does show the water-right line and the energy estimate.
    await expect(
      office.getByText('Water right', { exact: true }).first(),
    ).toBeVisible();
    await expect(office.getByText('Estimate cost')).toBeVisible();
    test.fail(
      true,
      'gap: the preview has no charged-versus-delivered pair, and the settled receipt is a small block in the preview footer rather than a post-commit stage with "Schedule another pass"',
    );
    await expect(office.getByText(/Schedule another pass/i)).toBeVisible();
  });

  test('The Water desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field water card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: 'Guided irrigation' }),
    ).toBeVisible();
    // The Water desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: there is no focusable field water card to return to - Escape closes the Farm office instead',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: 'Guided irrigation' }),
    ).toBeFocused();
  });

  test('A test names the behaviour: a partial pass receipt keeps both charged and delivered figures and can never be counted twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: no partial-pass receipt exists, so it can neither keep charged and delivered figures nor prove they are counted once; results F27-01 is the reason the two figures disagree - the right is debited the nominal depth while the soil receives the VRI-weighted depth - and the single IRR-<order.id> event is what prevents a double count',
    );
    await expect(office.getByText(/counted twice|double-count/i)).toBeVisible();
    await expect(office.getByText(/charged/i).first()).toBeVisible();
  });
});
