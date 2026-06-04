// Explicit icon map (named imports keep the bundle small vs. import *).
import {
  Calculator, MoveHorizontal, Equal, Divide, Hash, Trophy, Replace,
  CornerDownLeft, AlignVerticalJustifyCenter, GraduationCap, Smile, Gauge,
  Flame, Lock, Star, BarChart3, HelpCircle,
  Undo2, Crown, X, ArrowUpDown, Combine,
} from 'lucide-react'

const MAP = {
  Calculator, MoveHorizontal, Equal, Divide, Hash, Trophy, Replace,
  CornerDownLeft, AlignVerticalJustifyCenter, GraduationCap, Smile, Gauge,
  Flame, Lock, Star, BarChart3,
  Undo2, Crown, X, ArrowUpDown, Combine,
}

export function Icon({ name, ...rest }) {
  const C = MAP[name] || HelpCircle
  return <C {...rest} />
}
