export const monthsBetween = (from, to = new Date()) =>
  Math.max(
    0,
    (to.getFullYear() - new Date(from).getFullYear()) * 12 +
      to.getMonth() -
      new Date(from).getMonth(),
  );
export const yearsBetween = (from, to = new Date()) =>
  Math.max(0, (new Date(to) - new Date(from)) / (365.25 * 86400000));
