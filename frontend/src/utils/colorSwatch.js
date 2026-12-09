/**
 * Style for a colour circle.
 * One colour  -> filled with that colour.
 * Two colours -> split diagonally, half hex / half hex2 (e.g. a black & white dress).
 */
export function swatchStyle(color) {
  if (color?.hex2) {
    return { background: `linear-gradient(135deg, ${color.hex} 50%, ${color.hex2} 50%)` }
  }
  return { backgroundColor: color?.hex }
}
