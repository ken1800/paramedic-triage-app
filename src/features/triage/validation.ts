import * as yup from 'yup';

export const triageFormSchema = yup.object({
  patientName: yup.string().trim().required('Patient name is required'),
  conditionDescription: yup.string().trim().required('Condition description is required'),
  priority: yup
    .number()
    .oneOf([1, 2, 3, 4, 5] as const, 'Select a priority level')
    .required('Priority level is required'),
  status: yup
    .string()
    .oneOf(['Pending', 'In-Transit'] as const)
    .required('Status is required'),
});

export type TriageFormValues = yup.InferType<typeof triageFormSchema>;
