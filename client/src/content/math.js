// ---------------------------------------------------------------------------
// Tiny linear-algebra model shared by the content engine, the <MathExpr>
// renderer, and the test suite. We only ever deal with LINEAR expressions in
// x and/or y, so an expression is just a list of terms.
// ---------------------------------------------------------------------------

/** A term = coefficient × variable. vars is '' (constant), 'x', or 'y'. */
export const term = (coef, vars = '') => ({ coef, vars })

/** An equation: left = right, each side an array of terms. */
export const eq = (left, right) => ({ left, right })

/** Evaluate an expression for given variable values (used in tests). */
export function evalExpr(expr, vals = {}) {
  return expr.reduce(
    (sum, t) => sum + t.coef * (t.vars ? (vals[t.vars] ?? 0) : 1),
    0,
  )
}

// ---- number theory helpers --------------------------------------------------
export const gcd = (a, b) => {
  a = Math.abs(a); b = Math.abs(b)
  while (b) { [a, b] = [b, a % b] }
  return a || 1
}
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b)

// ---- rendering --------------------------------------------------------------
// Break an expression into render-ready "parts". Each part carries the operator
// that should appear BEFORE it ('' for a leading positive term, '-' for a
// leading negative term, '+'/'-' otherwise) and a body string using the
// absolute coefficient. <MathExpr> styles these; fmtExpr() joins them to text.
export function exprParts(expr) {
  const parts = []
  expr.forEach((t) => {
    if (t.coef === 0) return
    const neg = t.coef < 0
    const abs = Math.abs(t.coef)
    const body = t.vars ? (abs === 1 ? t.vars : `${abs}${t.vars}`) : `${abs}`
    if (parts.length === 0) parts.push({ op: neg ? '-' : '', body })
    else parts.push({ op: neg ? '-' : '+', body })
  })
  if (parts.length === 0) parts.push({ op: '', body: '0' })
  return parts
}

export function fmtExpr(expr) {
  return exprParts(expr)
    .map((p, i) =>
      i === 0
        ? (p.op === '-' ? '-' : '') + p.body
        : ` ${p.op} ${p.body}`,
    )
    .join('')
}

export const fmtEq = (e) => `${fmtExpr(e.left)} = ${fmtExpr(e.right)}`

// Pretty operator glyphs for prompts/answers (− × ÷ instead of - * /).
export const OP_GLYPH = { '+': '+', '-': '−', '*': '×', '/': '÷' }
