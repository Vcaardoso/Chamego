
import { supabase } from './supabase'

type TableName =
  | 'notes'
  | 'reminders'
  | 'calendar_events'
  | 'habits'
  | 'habit_progress'
  | 'self_care_days'
  | 'diary_entries'
  | 'dreams'
  | 'memories'
  | 'inspiration_albums'
  | 'inspiration_photos'
  | 'pinterest_boards'
  | 'profiles'
  | 'user_settings'
  | 'spotify_playlists'

async function getUserId() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error
  if (!data.user) throw new Error('Usuário não autenticado.')

  return data.user.id
}

export async function getAll<T>(table: TableName): Promise<T[]> {
  const userId = await getUserId()

  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('user_id', userId)

  if (error) throw error

  return (data ?? []) as T[]
}

export async function insertOne<T extends Record<string, unknown>>(
  table: TableName,
  values: T
) {
  const userId = await getUserId()

  const { data, error } = await supabase
    .from(table)
    .insert({ ...values, user_id: userId })
    .select()
    .single()

  if (error) throw error

  return data
}

export async function updateOne(
  table: TableName,
  id: number | string,
  values: Record<string, unknown>
) {
  const userId = await getUserId()

  const { data, error } = await supabase
    .from(table)
    .update(values)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error

  return data
}

export async function deleteOne(
  table: TableName,
  id: number | string
) {
  const userId = await getUserId()

  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw error
}

export async function upsertOne(
  table: TableName,
  values: Record<string, unknown>,
  conflictColumn = 'user_id'
) {
  const userId = await getUserId()

  const { data, error } = await supabase
    .from(table)
    .upsert(
      { ...values, user_id: userId },
      { onConflict: conflictColumn }
    )
    .select()
    .single()

  if (error) throw error

  return data
}
