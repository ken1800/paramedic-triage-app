import { triageFormSchema } from '../validation';

describe('triageFormSchema', () => {
  const validValues = {
    patientName: 'Jane Mwangi',
    conditionDescription: 'Chest trauma, difficulty breathing',
    priority: 1,
    status: 'Pending' as const,
  };

  it('accepts a fully filled valid submission', async () => {
    await expect(triageFormSchema.validate(validValues)).resolves.toBeDefined();
  });

  it('rejects a blank patient name', async () => {
    await expect(
      triageFormSchema.validate({ ...validValues, patientName: '' }),
    ).rejects.toThrow(/patient name/i);
  });

  it('rejects a blank condition description', async () => {
    await expect(
      triageFormSchema.validate({ ...validValues, conditionDescription: '' }),
    ).rejects.toThrow(/condition description/i);
  });

  it('rejects a missing priority', async () => {
    await expect(
      triageFormSchema.validate({ ...validValues, priority: undefined }),
    ).rejects.toThrow(/priority/i);
  });

  it('rejects a priority outside 1-5', async () => {
    await expect(triageFormSchema.validate({ ...validValues, priority: 6 })).rejects.toThrow();
  });

  it('rejects a status outside the enum', async () => {
    await expect(
      triageFormSchema.validate({ ...validValues, status: 'Discharged' }),
    ).rejects.toThrow();
  });
});
