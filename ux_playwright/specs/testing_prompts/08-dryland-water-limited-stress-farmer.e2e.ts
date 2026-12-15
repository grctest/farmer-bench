import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Dryland / water-limited stress farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk's Water card (right, well,
 * storage), the Irrigation planner, the Weather strip with the frost card, the
 * Winter to-do list, and the season summary.
 *
 * Analysis (Partially supported): the Water desk is unusually complete for a
 * dry year (season limit/used/left, well flow, source comparison, a
 * stress-sorted irrigation planner, sensor confidence, frost/winterisation
 * watch and a settled-pass receipt), but the guided pass does not show the
 * stage weight or the season remainder it would leave, an unpublished right
 * balance renders as `0 ML left`, fields and sources are shown by raw id,
 * frost protection has no arm control, the yield factor and a
 * survivable/unwinnable verdict are never projected, so the binding constraint
 * is visible but its consequence is not.
 */
const prompt = loadPrompt('testing_prompts/08-dryland-water-limited-stress-farmer.md');

/** The farm office with the Water desk open. */
async function waterDesk(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Water & Energy');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the guided irrigation pass and walk to its review preview. */
async function irrigationPreview(page: Parameters<typeof openOffice>[0]) {
  const office = await waterDesk(page);
  await office.getByRole('button', { name: 'Guided irrigation' }).click();
  const wizard = office.getByRole('region', { name: 'Irrigation pass' });
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: 'Review' }).click();
  await wizard.getByRole('button', { name: 'Review' }).click();
  return { office, wizard };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A purchase updates the annual limit, and an over-limit request is refused with the enabling tool named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The right is published with its limit and balance, in ML.
    await expect(office.getByText('Water rights')).toBeVisible();
    await expect(office.getByText(/ML/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the rights card shows limit, used and remaining, but no over-limit irrigation request is refused with the enabling action named - the refusal only exists inside the guided pass engine gate',
    );
    await expect(
      office.getByText(/exceeds your remaining right/i).first(),
    ).toBeVisible();
  });

  test('Every moisture figure is labeled measured or estimated with its source.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The sensor card is honest about being an estimate.
    await expect(office.getByText('Sensor confidence')).toBeVisible();
    await expect(
      office.getByText(/Sensor advice is an estimate, not truth/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sensor card says advice is an estimate in general, but no individual moisture figure is labelled measured or estimated with its source',
    );
    await expect(office.getByText(/measured/i).first()).toBeVisible();
  });

  test('An irrigation preview shows litres, energy, stage weight and the season remainder.', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await irrigationPreview(page);
    // The preview prices the pass: volume in litres, energy in kWh, cost in $.
    await expect(wizard.getByText('Estimate volume')).toBeVisible();
    await expect(wizard.getByText(/\d[\d,]* L\b/).first()).toBeVisible();
    await expect(wizard.getByText('Estimate energy')).toBeVisible();
    await expect(wizard.getByText('Estimate cost')).toBeVisible();
    test.fail(
      true,
      'gap: the preview lists depth, acres, volume, energy and cost only - it never shows the stage weight nor the season remainder this pass would leave (the planner table badges stage weight, the preview does not)',
    );
    await expect(wizard.getByText(/stage weight/i)).toBeVisible();
    await expect(
      wizard.getByText(/after this pass|leaves .*for the season|season remainder/i).first(),
    ).toBeVisible();
  });

  test('A failed well or pump blocks irrigation with the two fixes offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // Well flow is the water desk's readout.
    await expect(office.getByText('Capacity')).toBeVisible();
    await expect(office.getByText(/ML/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no failed-well state is rendered, and the engine gate offers at most one enabling action - never the two fixes (service the pump or add a generator) in the same place',
    );
    await expect(office.getByText(/service the pump|pump service/i).first()).toBeVisible();
    await expect(office.getByText(/generator/i).first()).toBeVisible();
  });

  test('Frost protection states its cap and executes at Night from an Evening arm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(office.getByText(/Frost watch & winterisation/)).toBeVisible();
    test.fail(
      true,
      "gap: the frost card shows tonight's low, the deadline and the checklist, but there is no Evening arm action, no protection cap and no Night execution outcome",
    );
    await expect(office.getByText(/protection cap|cap of \d+%/i).first()).toBeVisible();
    await expect(office.getByRole('button', { name: /arm frost/i })).toBeVisible();
  });

  test('A missed winterisation posts the documented charge.', async ({ page }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(office.getByText('Winterisation checklist')).toBeVisible();
    await expect(
      office
        .getByText(/\d+ of \d+ done/)
        .or(office.getByText(/No winterisation checklist reported/)),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no missed-winterisation charge is posted on a fresh farm; the burst charge is only a single global repair estimate inside the checklist, with no per-system consequence',
    );
    await expect(
      office.getByText(/burst.?pipe charge|charged for the burst/i).first(),
    ).toBeVisible();
  });

  test('The season verdict states whether the configuration was survivable, without inventing numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // Stress is published per field, but never converted to a season verdict.
    await expect(office.getByText('Stress').first()).toBeVisible();
    test.fail(
      true,
      'gap: the stress percentage is shown but never converted to a yield factor or a survivable/unwinnable verdict; the season summary only carries a score',
    );
    await expect(office.getByText(/survivable|unwinnable/i).first()).toBeVisible();
  });

  test('No field id, pump id or raw tool name appears on the Water card or planner; fields and systems are picked by name with their status.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    // Rows exist, but they are led by raw ids in monospace.
    await expect(office.getByRole('columnheader', { name: 'Field' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: fields, sources, rights and sensors all render their raw ids in monospace (water-desk.tsx:721,785,925,1036,1469,1725), and there is no picker by name and status',
    );
    await expect(
      office.getByRole('button', { name: /name and status|picked by name/i }).first(),
    ).toBeVisible();
  });

  test('Volume is bounded by the right and the well, unit-labelled (litres or mm), and defaulted to the stage recommendation; the season remainder is shown before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await irrigationPreview(page);
    // The depth is a labelled millimetre field and the volume derives from it.
    await expect(wizard.getByText('Depth')).toBeVisible();
    await expect(wizard.getByText(/\d+ mm/).first()).toBeVisible();
    await expect(wizard.getByText('Estimate volume')).toBeVisible();
    test.fail(
      true,
      'gap: no volume field is bounded by the right and the well, unit-labelled in litres, defaulted to the stage recommendation, or paired with a season remainder before and after',
    );
    await expect(wizard.getByText(/stage recommendation/i)).toBeVisible();
  });

  test('Every moisture number is labelled measured or estimated with its source, and an unpublished value is "not measured", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(office.getByText('Sensor confidence')).toBeVisible();
    test.fail(
      true,
      'gap: missing moisture figures print "Not published" or an em dash, never "not measured", and no figure is labelled measured or estimated with a source',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The irrigation preview (litres, energy, stage weight, remainder) is visible before confirm, and the receipt repeats it.', async ({
    page,
  }) => {
    await startFarm(page);
    const { wizard } = await irrigationPreview(page);
    await expect(wizard.getByText('Estimate volume')).toBeVisible();
    await expect(wizard.getByText('Estimate energy')).toBeVisible();
    test.fail(
      true,
      'gap: the preview has litres and energy, but no stage weight or remainder, and the settled receipt repeats only season ML, kWh and cost - never per-zone factors or the right before and after',
    );
    await expect(wizard.getByText(/right before and after/i)).toBeVisible();
  });

  test('The planner and frost card are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no frost arm action, so the keyboard path from arming frost to its Night execution cannot be exercised; the planner is inline with no roving focus',
    );
    await expect(
      office.getByRole('button', { name: /arm frost/i }).first(),
    ).toBeVisible();
  });
});
