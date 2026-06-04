// Human labels for the pedagogical step kinds (used on Result + Dashboard).
export const KIND_LABEL = {
  'isolate-op': 'Move the constant',
  'equation-after': 'Equation after',
  'solve-op': 'Choose the operation',
  'solve-value': 'Solve for x',
  'isolate-var': 'Isolate a variable',
  'substitute-simplify': 'Substitute & simplify',
  'solve-y': 'Solve the equation',
  'back-substitute': 'Back-substitute',
  'elim-multipliers': 'Find multipliers',
  'elim-addsub': 'Add or subtract',
  'elim-combine': 'Combine equations',
}
export const kindLabel = (k) => KIND_LABEL[k] || k
