import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const configurado = Boolean(url && key)
export const supabase = createClient(url || 'https://falta-configurar.supabase.co', key || 'falta')

// Ejecuta una consulta y lanza error legible
export async function q(promesa) {
  const { data, error } = await promesa
  if (error) throw new Error(traducirError(error.message))
  return data
}

export function traducirError(msg = '') {
  if (msg.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos'
  if (msg.includes('Email not confirmed')) return 'Debes confirmar tu correo antes de ingresar'
  if (msg.includes('row-level security')) return 'No tienes permiso para realizar esta acción'
  if (msg.includes('duplicate key')) return 'Ya existe un registro con esos datos'
  if (msg.includes('User already registered')) return 'Ese correo ya tiene una cuenta'
  if (msg.includes('Password should be')) return 'La contraseña debe tener al menos 6 caracteres'
  return msg
}

export async function urlFirmada(bucket, path) {
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 10)
  return data?.signedUrl
}
