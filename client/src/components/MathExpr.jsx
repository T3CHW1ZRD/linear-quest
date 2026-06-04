import { exprParts } from '../content/math.js'

// Render a body token like "3x" / "x" / "7" with the variable in italics.
function Body({ text }) {
  const m = /^(\d*)([a-z]?)$/i.exec(text)
  if (!m) return <span>{text}</span>
  const [, num, v] = m
  return (
    <>
      {num && <span>{num}</span>}
      {v && <span className="var">{v}</span>}
    </>
  )
}

export function Expression({ expr }) {
  const parts = exprParts(expr)
  return (
    <span>
      {parts.map((p, i) =>
        i === 0 ? (
          <span key={i}>
            {p.op === '-' && <span className="op" style={{ marginLeft: 0, marginRight: '0.12em' }}>−</span>}
            <Body text={p.body} />
          </span>
        ) : (
          <span key={i}>
            <span className="op">{p.op === '-' ? '−' : '+'}</span>
            <Body text={p.body} />
          </span>
        ),
      )}
    </span>
  )
}

export function EquationView({ eq, tag }) {
  return (
    <span className="math eqrow">
      {tag && <span className="tag">{tag}</span>}
      <Expression expr={eq.left} />
      <span className="eqls">=</span>
      <Expression expr={eq.right} />
    </span>
  )
}

// Render a step's display context (a single equation or a 2-equation system).
export function MathContext({ context }) {
  if (!context) return null
  if (context.type === 'system') {
    return (
      <div className="system">
        {context.eqs.map((e, i) => (
          <EquationView key={i} eq={e} tag={context.labels?.[i]} />
        ))}
      </div>
    )
  }
  return <EquationView eq={context.eq} />
}
