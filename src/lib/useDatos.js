import { useCallback, useEffect, useState } from 'react'

// Carga datos asíncronos con estado de carga/error y función para recargar
export function useDatos(fn, deps = []) {
  const [data, setData] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ejecutar = useCallback(fn, deps)

  const recargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setData(await ejecutar())
    } catch (e) {
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }, [ejecutar])

  useEffect(() => {
    recargar()
  }, [recargar])

  return { data, cargando, error, recargar, setData }
}
