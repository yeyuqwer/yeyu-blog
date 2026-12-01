export const radialOffsets = [-180, -135, -90, -45, 0].map(angle => ({
  x: Math.round(Math.cos((angle * Math.PI) / 180) * 84),
  y: Math.round(Math.sin((angle * Math.PI) / 180) * 84),
}))
