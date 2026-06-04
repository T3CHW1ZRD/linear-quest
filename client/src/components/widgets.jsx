import { useEffect, useRef } from 'react'

const GLYPH = { '+': '+', '-': '−', '*': '×', '/': '÷' }

// keep only an optional leading minus and digits
export const sanitizeInt = (s) =>
  String(s).replace(/[^0-9-]/g, '').replace(/(?!^)-/g, '').slice(0, 5)

// ---- op-builder: pick an operator, type a number --------------------------
export function OpBuilder({ step, value, onChange }) {
  const op = value?.op ?? null
  const num = value?.value ?? ''
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
  }, [step])
  return (
    <div className="col gap-m" style={{ alignItems: 'center' }}>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {step.ops.map((o) => (
          <button
            key={o}
            type="button"
            className={`chip ${op === o ? 'selected' : ''}`}
            onClick={() => onChange({ op: o, value: num })}
          >
            {GLYPH[o]}
          </button>
        ))}
      </div>
      <input
        ref={ref}
        className="slot"
        inputMode="numeric"
        placeholder="?"
        value={num}
        onChange={(e) => onChange({ op, value: sanitizeInt(e.target.value) })}
      />
    </div>
  )
}

// ---- blanks: fill the slots in a templated line ---------------------------
export function Blanks({ step, value, onChange }) {
  const parts = step.template.parts
  const count = parts.filter((p) => p.blank != null).length
  const vals = value ?? Array(count).fill('')
  const firstRef = useRef(null)
  useEffect(() => {
    firstRef.current?.focus()
  }, [step])
  const set = (idx, v) => {
    const next = vals.slice()
    next[idx] = v
    onChange(next)
  }
  return (
    <div className="slotline">
      {parts.map((p, i) =>
        p.text != null ? (
          <span className="lbl" key={i}>
            {p.text}
          </span>
        ) : (
          <span className="suffix-wrap" key={i}>
            <input
              ref={p.blank === 0 ? firstRef : null}
              className="slot"
              inputMode="numeric"
              placeholder="?"
              value={vals[p.blank] ?? ''}
              onChange={(e) => set(p.blank, sanitizeInt(e.target.value))}
            />
            {p.suffix && <span className="suf">{p.suffix}</span>}
          </span>
        ),
      )}
    </div>
  )
}

// ---- number: prefix + one slot --------------------------------------------
export function NumberInput({ step, value, onChange }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
  }, [step])
  const prefix = step.prefix || ''
  return (
    <div className="slotline">
      {prefix && (
        <span className="lbl">
          <span className="suf">{prefix[0]}</span>
          {prefix.slice(1)}
        </span>
      )}
      <input
        ref={ref}
        className="slot"
        inputMode="numeric"
        placeholder="?"
        value={value ?? ''}
        onChange={(e) => onChange(sanitizeInt(e.target.value))}
      />
    </div>
  )
}

// ---- choice: big tap buttons (auto-submit) --------------------------------
export function ChoiceButtons({ step, onSubmit }) {
  return (
    <div className="grid2">
      {step.options.map((o, i) => (
        <button key={o.id} type="button" className="btn big" onClick={() => onSubmit(o.id)}>
          <span className="muted" style={{ fontSize: 13 }}>{i + 1}</span>&nbsp;{o.label}
        </button>
      ))}
    </div>
  )
}
