// Devuelve el conjunto de IDs de personas que dependen (directa o indirectamente) de "jefeId"
export function subordinados(personas, jefeId) {
  const hijos = {}
  personas.forEach((p) => {
    if (p.jefe_id) (hijos[p.jefe_id] ||= []).push(p.id)
  })
  const res = new Set()
  const pila = [...(hijos[jefeId] || [])]
  while (pila.length) {
    const id = pila.pop()
    if (res.has(id)) continue
    res.add(id)
    pila.push(...(hijos[id] || []))
  }
  return res
}
