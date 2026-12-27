// One payment covers school tuition and future class promotions, not entrance or yoga.
export const TUITION_LIFETIME_VERSION = 'tuition-lifetime-v1';
export function tuitionLifetimeFee(grade: number): number {
  if (!Number.isInteger(grade) || grade < 5 || grade > 12) {
    throw new Error('Choose a class from 5 to 12');
  }
  return 100;
}
// Historical orders must retain their original amount during verification.
export function legacyTuitionMonthlyFee(grade: number): number {
  tuitionLifetimeFee(grade);
  return grade <= 7 ? 200 : grade <= 9 ? 300 : 400;
}
